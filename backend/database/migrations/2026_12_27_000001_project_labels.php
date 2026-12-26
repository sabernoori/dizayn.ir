<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

return new class extends Migration {
    public function up(): void {
        $path = database_path('seeders/project-labels.json');
        foreach (json_decode(File::get($path),true,512,JSON_THROW_ON_ERROR) as $row) {
            DB::table('content')->insertOrIgnore(['id'=>$row['id'],'published'=>json_encode($row)]);
        }
        $items = DB::table('content')->whereNotNull('published')->pluck('published')->map(fn($row)=>json_decode($row,true));
        File::replace(base_path('../src/data/site.json'),json_encode($items->where('group','!=',9)->values(),JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES));
    }
};
