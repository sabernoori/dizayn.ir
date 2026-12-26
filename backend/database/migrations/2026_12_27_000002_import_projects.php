<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

return new class extends Migration {
    public function up(): void {
        $samples = json_decode(File::get(database_path('seeders/projects.json')),true,512,JSON_THROW_ON_ERROR);
        foreach ($samples as $row) {
            DB::table('content')->insertOrIgnore(['id'=>$row['id'],'published'=>json_encode($row)]);
        }
        $review = DB::table('content')->where('id','review-0')->first();
        if ($review) {
            foreach (['published','draft'] as $field) {
                if (!$review->$field) continue;
                $data = json_decode($review->$field,true);
                $data['projectSlugs'] ??= ['ident'];
                DB::table('content')->where('id','review-0')->update([$field=>json_encode($data)]);
            }
        }
        $rows = DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($json)=>json_decode($json,true));
        File::replace(base_path('../src/data/site.json'),json_encode($rows->where('group','!=',9)->values(),JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES));
    }
};
