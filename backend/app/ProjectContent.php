<?php
namespace App;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class ProjectContent
{
    public static function fields(Request $request): array
    {
        $data = $request->validate([
            'covers'=>'sometimes|array:full,branding,web,app',
            'covers.*'=>['nullable','string','regex:~^/images/[\w-]+\.(avif|webp|jpg|png)$~'],
            'heroDesktop'=>['nullable','regex:~^/images/[\w-]+\.(avif|webp|jpg|png)$~'],
            'heroMobile'=>['nullable','regex:~^/images/[\w-]+\.(avif|webp|jpg|png)$~'],
            'heroAlt'=>'nullable|string|max:300',
            'categories'=>'sometimes|array|list|max:4',
            'categories.*'=>['distinct',\Illuminate\Validation\Rule::in(json_decode(File::get(base_path('../src/data/projectCategories.json')),true))],
            'client'=>'nullable|string|max:200','location'=>'nullable|string|max:200',
            'international'=>'boolean','calendar'=>'in:jalali,gregorian','year'=>'nullable|string|max:4',
            'description'=>'nullable|string|max:5000','challenge'=>'nullable|string|max:5000',
            'solution'=>'nullable|string|max:5000','liveUrl'=>'nullable|url:http,https|max:2000',
            'showReviews'=>'boolean','relatedMode'=>'in:auto,industry,service,manual,none',
            'related'=>'array|list','related.*'=>'alpha_dash:ascii|distinct',
            'links'=>'array|list','links.*'=>'alpha_dash:ascii|distinct',
            'gallery'=>'array|list|max:100','gallery.*'=>'array:layout,height,items',
            'gallery.*.layout'=>'required|in:single,pair,wideLeft,wideRight,triple',
            'gallery.*.height'=>'required|integer|min:80',
            'gallery.*.items'=>'required|array|list|max:3',
            'gallery.*.items.*'=>'array:type,src,alt,span',
            'gallery.*.items.*.type'=>'required|in:image,video',
            'gallery.*.items.*.src'=>'nullable|string|max:2048',
            'gallery.*.items.*.alt'=>'nullable|string|max:400'
        ]);
        if ($request->action==='publish' && isset($data['categories'])) {
            abort_unless(($data['categories'][0] ?? null)===$request->input('values.1'),422,'دسته اصلی را انتخاب کنید.');
        }
        $layouts = json_decode(File::get(base_path('../src/data/galleryLayouts.json')),true);
        foreach ($data['gallery'] ?? [] as $i=>$row) {
            $layout = $layouts[$row['layout']];
            abort_unless(count($row['items'])===count($layout['spans']),422,'تعداد رسانه‌ها با چیدمان ردیف هماهنگ نیست.');
            foreach ($row['items'] as $j=>$item) {
                $data['gallery'][$i]['items'][$j]['span'] = $layout['spans'][$j];
                $src = $item['src'] ?? '';
                if (!$src) continue;
                $video = $item['type']==='video';
                $local = $video ? '~^/images/[\w-]+\.(mp4|webm)$~' : '~^/images/[\w-]+\.(avif|webp|jpg|png)$~';
                $remote = $video && filter_var($src,FILTER_VALIDATE_URL) && in_array(parse_url($src,PHP_URL_SCHEME),['http','https']);
                abort_unless($remote || preg_match($local,$src),422,'نشانی رسانه معتبر نیست.');
            }
        }
        return $data;
    }

    public static function sync(string $id,array $links,bool $deleting=false): void
    {
        foreach (DB::table('content')->lockForUpdate()->get() as $row) {
            $changes = [];
            $selected = in_array($row->id,$links,true);
            $previous = json_decode($row->published ?? $row->draft,true);
            // Preserve independent draft assignments when publishing unrelated project edits.
            if ($selected === in_array($id,$previous['projectSlugs'] ?? [],true) && !$deleting) continue;
            foreach (['draft','published'] as $field) {
                if (!$row->$field) continue;
                $record = json_decode($row->$field,true);
                if (!in_array($record['group'],[4,7,8,9],true)) continue;
                $projects = $record['projectSlugs'] ?? [];
                if ($selected===in_array($id,$projects,true)) continue;
                $record['projectSlugs'] = $selected ? [...$projects,$id] : array_values(array_diff($projects,[$id]));
                $changes[$field] = json_encode($record,JSON_THROW_ON_ERROR);
            }
            if ($changes) DB::table('content')->where('id',$row->id)->update($changes+['version'=>$row->version+1]);
        }
    }
}
