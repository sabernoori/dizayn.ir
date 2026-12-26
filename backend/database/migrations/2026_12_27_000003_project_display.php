<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

return new class extends Migration {
    public function up(): void {
        DB::transaction(function(){
            $ident=DB::table('content')->where('id','ident')->first();
            if ($ident) {
                $updates=[];
                foreach (['published','draft'] as $field) {
                    if (!$ident->$field) continue;
                    $row=json_decode($ident->$field,true);
                    if ($row['group']!==2 || !empty($row['image']) || array_filter($row['covers']??[])) continue;
                    foreach (['full','branding','web','app'] as $key) {
                        $row['covers'][$key]="/images/ident-demo-$key.webp";
                    }
                    $row['image']=$row['covers']['full'];
                    $updates[$field]=json_encode($row,JSON_THROW_ON_ERROR);
                }
                if ($updates) DB::table('content')->where('id','ident')->update($updates+['version'=>$ident->version+1]);
            }
            $projects=DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($x)=>json_decode($x,true))->where('group',2)->sortBy('order');
            $settings=['id'=>'project-display','group'=>10,'values'=>['نمایش پروژه‌ها'],'homeLimit'=>6,'pageLimit'=>12,'sequence'=>$projects->pluck('id')->values()->all()];
            $categories=json_decode(File::get(base_path('../src/data/projectCategories.json')),true);
            foreach (['all','full','branding','web','app'] as $i=>$key) {
                $settings['featured'][$key]=$projects->filter(function($p) use($i,$categories){
                    $tags=$p['categories']??[$p['values'][1]];
                    return !$i || in_array($categories[0],$tags) || in_array($categories[$i-1],$tags);
                })->take(6)->pluck('id')->values()->all();
            }
            DB::table('content')->insertOrIgnore(['id'=>$settings['id'],'published'=>json_encode($settings,JSON_THROW_ON_ERROR)]);
            $rows=DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($x)=>json_decode($x,true));
            File::replace(base_path('../src/data/site.json'),json_encode($rows->where('group','!=',9)->values(),JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
        });
    }
};
