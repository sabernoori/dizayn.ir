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
            return $item + ['version'=>$record->version, 'draft'=>isset($record->draft), 'live'=>isset($record->published)];
        });
    }

    public function image(Request $request)
    {
        $request->validate(['image'=>'required|image|mimes:jpg,jpeg,png,webp|max:6144|dimensions:max_width=5000,max_height=5000']);
        $file = $request->file('image');
        $name = Str::uuid().'.webp';
        $dir = base_path('../public/images');
        $image = imagecreatefromstring($file->get());
        abort_unless($image,422);
        imagealphablending($image,false);
        imagesavealpha($image,true);
        abort_unless(imagewebp($image,$dir.'/'.$name,87),500);
        return ['src'=>'/images/'.$name];
    }

    public function save(Request $request)
    {
        $data = $request->validate([
            'id'=>'required|alpha_dash:ascii|max:80','version'=>'nullable|integer',
            'action'=>'required|in:publish,draft,hide,delete,discard',
            'group'=>'required|integer|between:1,6','values'=>'required|array|list|max:3',
            'values.*'=>'nullable|string|max:5000','values.0'=>'required|string|max:255',
            'slug'=>['nullable','regex:/^[\pL\pN_-]+$/u','max:120'],
            'image'=>['nullable','regex:~^/images/[\w-]+\.(webp|jpg|svg|png)$~'],
            'order'=>'nullable|integer|min:0|max:99999','alt'=>'nullable|string|max:300',
            'places'=>'sometimes|array','emails'=>'sometimes|array',
            'places.*'=>'in:header,footer,contact,hero,article','emails.*'=>'in:header,footer,contact,hero,article',
            'html'=>'nullable|string|max:500000'
        ]);
        $action = $data['action'];
        $group = $data['group'];
        $id = $data['id'];
        abort_if(($group === 6) !== ($id === 'contact') || ($group === 6 && $action !== 'publish'),422);
        if ($action === 'publish') {
            $data['order'] ??= 0;
            $data['places'] ??= [];
            $data['emails'] ??= [];
            $request->validate(match ($group) {
                1=>['slug'=>'required','html'=>'required','image'=>'required','values.1'=>'required','values.2'=>'required'],
                4=>['values.1'=>'required','values.2'=>'required'],
                5=>['values.1'=>'required|url:https,http','image'=>'required'],
                6=>['values.0'=>'regex:/^[1-9][0-9]{7,14}$/','values.1'=>'required|email'],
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
            $draft = null;
            switch ($action) {
                case 'publish': $live = json_encode($data,JSON_THROW_ON_ERROR); break;
                case 'draft': $draft = json_encode($data,JSON_THROW_ON_ERROR); break;
                case 'hide': $draft = $old->draft ?? $live; $live = null; break;
                case 'delete': $live = null; break;
            }
            if ($draft || $live) {
                DB::table('content')->updateOrInsert(['id'=>$id],['draft'=>$draft,'published'=>$live,'version'=>$version+1]);
            } else {
                $table->delete();
            }
            if ($live !== ($old->published ?? null)) {
                $items = DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($item)=>json_decode($item,true));
                $slugs = $items->where('group',1)->pluck('slug');
                abort_if($slugs->duplicates()->isNotEmpty(),422,'این نامک قبلاً استفاده شده است.');
                File::replace(base_path('../src/data/site.json'),json_encode($items,JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
            }
        });
        return $this->index();
    }
}
