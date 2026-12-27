<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class ContentController extends Controller
{
    public function index()
    {
        return DB::table('content')->get()->map(function ($record) {
            $item = json_decode($record->draft ?? $record->published, true);
            if (in_array($item['group'],[1,2],true) && $record->published) {
                $item[$item['group']===1?'liveArticle':'liveProject']=array_intersect_key(json_decode($record->published,true),array_flip(['id','categories','values','covers','image','order','firstPublishedAt']));
            }
            return $item + ['liveProjects'=>json_decode($record->published ?? 'null')?->projectSlugs ?? null, 'liveSlug'=>json_decode($record->published ?? 'null')?->slug ?? null, 'version'=>$record->version, 'draft'=>isset($record->draft), 'live'=>isset($record->published)];
        });
    }

    public function image(Request $request)
    {
        $request->validate(['image'=>'required|file|max:6144|mimetypes:image/jpeg,image/png,image/webp,image/avif']);
        $file = $request->file('image');
        $size = @getimagesize($file->getRealPath());
        abort_unless($size && $size[0] > 0 && $size[1] > 0 && $size['mime'] === $file->getMimeType(), 422, 'تصویر معتبر نیست.');
        $dir = base_path('../public/images');
        $extensions = ['image/avif'=>'avif', 'image/webp'=>'webp', 'image/png'=>'png', 'image/jpeg'=>'jpg'];
        // Avoid a second lossy encode and avoid allocating large decoded bitmaps in GD.
        if (in_array($size['mime'], ['image/avif', 'image/webp'], true) || $size[0] * $size[1] > 20000000) {
            $name = Str::uuid().'.'.$extensions[$size['mime']];
            File::replace($dir.'/'.$name, $file->get());
            return ['src'=>'/images/'.$name];
        }
        abort_unless(function_exists('imageavif'), 503, 'پشتیبانی AVIF روی سرور فعال نیست.');
        $name = Str::uuid().'.avif';
        $image = imagecreatefromstring($file->get());
        abort_unless($image,422);
        if (!imageistruecolor($image)) {
            imagepalettetotruecolor($image);
        }
        imagealphablending($image,false);
        imagesavealpha($image,true);
        $path = $dir.'/'.$name;
        $stream = fopen('php://temp', 'w+b');
        try {
            abort_unless(imageavif($image, $stream, 75, 6), 500);
            rewind($stream);
            $bytes = stream_get_contents($stream);
            abort_unless($bytes && getimagesizefromstring($bytes), 500);
            File::replace($path, $bytes);
        } finally {
            fclose($stream);
        }
        return ['src'=>'/images/'.$name];
    }

    public function save(Request $request)
    {
        $data = $request->validate([
            'id'=>'required|alpha_dash:ascii|max:80','version'=>'nullable|integer',
            'action'=>'required|in:publish,draft,hide,delete,discard',
            'group'=>'required|integer|between:1,11','values'=>'required|array|list|max:3',
            'values.*'=>'nullable|string|max:5000','values.0'=>'required|string|max:255',
            'slug'=>['nullable','regex:/^[\pL\pN_-]+$/u','max:120'],
            'image'=>['nullable','regex:~^/images/[\w-]+\.(avif|webp|jpg|svg|png)$~'],
            'order'=>'nullable|integer|min:0|max:99999','alt'=>'nullable|string|max:300',
            'projectSlugs'=>'sometimes|array|list','projectSlugs.*'=>'string|alpha_dash:ascii|max:120|distinct',
            'bookingUrl'=>'sometimes|nullable|url:https,http|max:2048',
            'places'=>'sometimes|array','emails'=>'sometimes|array',
            'places.*'=>'in:header,footer,contact,hero,article','emails.*'=>'in:header,footer,contact,hero,article',
            'html'=>'nullable|string|max:500000'
        ]);
        $action = $data['action'];
        $group = $data['group'] = (int) $data['group'];
        abort_if(($group===10)!==($data['id']==='project-display'),422);
        abort_if(($group===11)!==($data['id']==='article-display'),422);
        if ($group===11) {
            abort_unless($action==='publish',422);
            $data += $request->validate([
                'homeLimit'=>'required|integer|min:1|max:24',
                'pageLimit'=>'required|integer|min:1|max:100',
                'sequence'=>'present|array|list','sequence.*'=>'alpha_dash:ascii|max:80|distinct',
                'featured'=>'present|array|list|max:24','featured.*'=>'alpha_dash:ascii|max:80|distinct',
                'slides'=>'present|array|list|max:3',
                'slides.*'=>'array:article,desktop,mobile,url',
                'slides.*.article'=>'required|alpha_dash:ascii|max:80|distinct',
                'slides.*.desktop'=>['nullable','regex:~^/images/[\w-]+\.(avif|webp|jpg|png)$~'],
                'slides.*.mobile'=>['nullable','regex:~^/images/[\w-]+\.(avif|webp|jpg|png)$~'],
                'slides.*.url'=>['nullable','string','max:2048',function($attribute,$value,$fail){
                    $local=str_starts_with($value,'/') && !str_starts_with($value,'//');
                    $external=filter_var($value,FILTER_VALIDATE_URL) && in_array(parse_url($value,PHP_URL_SCHEME),['http','https'],true);
                    if ((!$local && !$external) || str_contains($value,chr(92)) || preg_match('/[[:cntrl:] ]/',$value)) $fail('نشانی اسلاید معتبر نیست.');
                }]
            ]);
            $ids=DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($json)=>json_decode($json,true))->where('group',1)->pluck('id')->all();
            abort_if(array_diff(array_merge($data['sequence'],$data['featured'],array_column($data['slides'],'article')),$ids),422,'فقط مقاله منتشرشده قابل انتخاب است.');
            abort_if(count($data['featured'])>$data['homeLimit'],422,'تعداد منتخب‌ها بیشتر از سقف نمایش است.');
        }
        if ($group===10) {
            abort_unless($action==='publish',422);
            $rules = [
                'homeLimit'=>'required|integer|min:1|max:60',
                'pageLimit'=>'required|integer|min:1|max:100',
                'featured'=>'required|array:all,full,branding,web,app',
                'priorityMode'=>'sometimes|in:auto,manual',
            ];
            foreach (['sequence','featured.all','featured.full','featured.branding','featured.web','featured.app'] as $key) {
                $rules[$key]='present|array|list'.($key==='sequence'?'':'|max:'.$request->integer('homeLimit'));
                $rules[$key.'.*']='string|alpha_dash:ascii|max:80|distinct:strict';
            }
            $data += $request->validate($rules);
        }
        if ($group === 2 && in_array($action,['publish','draft'])) {
            $data += \App\ProjectContent::fields($request);
        }
        $id = $data['id'];
        abort_if(($group === 6) !== ($id === 'contact') || ($group === 6 && $action !== 'publish'),422);
        if ($action === 'publish') {
            $data['order'] ??= 0;
            $data['places'] ??= [];
            $data['emails'] ??= [];
            $request->validate(match ($group) {
                1=>['slug'=>'required','html'=>'required','image'=>'required','values.1'=>'required','values.2'=>'required'],
                2=>['slug'=>'required|alpha_dash:ascii','values.1'=>['required',\Illuminate\Validation\Rule::in(json_decode(File::get(base_path('../src/data/projectCategories.json')),true))],'client'=>'required','year'=>'required|digits:4','location'=>'required','links'=>'present|array'],
                4=>['values.1'=>'required','values.2'=>'required'],
                5=>['values.1'=>'required|url:https,http','image'=>'required'],
                7,8=>['slug'=>'required','projectSlugs'=>'present|array'],
                9=>['slug'=>'required','projectSlugs'=>'required|array|min:1'],
                6=>['values.0'=>'regex:/^[1-9][0-9]{7,14}$/','values.1'=>'required|email'],
                10,11=>[],
                default=>['values.1'=>'required']
            });
        }
        $version = $data['version'] ?? 0;
        unset($data['action'],$data['version']);
        $data['values'] = array_map(fn($v)=>$v ?? '',$data['values']);
        DB::transaction(function () use ($id,$data,$version,$action,$group) {
            $table = DB::table('content')->where('id',$id);
            $old = $table->lockForUpdate()->first();
            abort_if(($old->version ?? 0) !== $version,409,'محتوا تغییر کرده است. صفحه را تازه کنید.');
            abort_if($old && json_decode($old->draft ?? $old->published)->group !== $group,422);
            $live = $old->published ?? null;
            if ($group === 2 && in_array($action, ['draft','publish'], true)) {
                // Legacy live projects keep their existing rank, even after editing.
                $previous = json_decode($live ?? $old->draft ?? '{}');
                $data['firstPublishedAt'] = $previous->firstPublishedAt
                    ?? ($live ? 0 : ($action === 'publish' ? microtime(true) : null));
            }
            $draft = null;
            switch ($action) {
                case 'publish':
                    $published = $data;
                    if ($group === 2) {
                        \App\ProjectContent::sync($id,$data['links']);
                        unset($published['links']);
                    }
                    $live = json_encode($published,JSON_THROW_ON_ERROR);
                    break;
                case 'draft': $draft = json_encode($data,JSON_THROW_ON_ERROR); break;
                case 'hide':
                    $draft = $old->draft ?? $live;
                    if ($group === 2 && $live) {
                        $hidden = json_decode($draft, true);
                        $hidden['firstPublishedAt'] = json_decode($live)->firstPublishedAt ?? 0;
                        $draft = json_encode($hidden, JSON_THROW_ON_ERROR);
                    }
                    $live = null;
                    break;
                case 'delete':
                    if ($group === 2) \App\ProjectContent::sync($id,[],true);
                    $live = null;
                    break;
            }
            if ($draft || $live) {
                DB::table('content')->updateOrInsert(['id'=>$id],['draft'=>$draft,'published'=>$live,'version'=>$version+1]);
            } else {
                $table->delete();
            }
            if ($live !== ($old->published ?? null) || ($group === 2 && in_array($action, ['publish','delete'], true))) {
                $items = DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($item)=>json_decode($item,true));
                $slugs = $items->where('group',1)->pluck('slug');
                abort_if($slugs->duplicates()->isNotEmpty(),422,'این نامک قبلاً استفاده شده است.');
                foreach ([2,7,8,9] as $kind) {
                    $names = $items->where('group',$kind)->pluck('slug');
                    abort_if($names->duplicatesStrict()->isNotEmpty(),422,'نامک تکراری است.');
                }
                if ($group === 9 || $group === 2) {
                    File::replace(storage_path('app/private/selections.json'),json_encode($items->where('group',9)->values(),JSON_THROW_ON_ERROR));
                }
                $items = $items->where('group','!=',9)->values();
                File::replace(base_path('../src/data/site.json'),json_encode($items,JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
            }
        });
        return $this->index();
    }
}
