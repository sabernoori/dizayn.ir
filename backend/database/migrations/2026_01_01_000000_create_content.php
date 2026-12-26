<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void {
        Schema::create('content', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->text('published')->nullable();
            $table->text('draft')->nullable();
            $table->unsignedInteger('version')->default(1);
        });
        foreach (json_decode(file_get_contents(base_path('../src/data/site.json')),true,512,JSON_THROW_ON_ERROR) as $row) {
            DB::table('content')->insert(['id'=>$row['id'],'published'=>json_encode($row)]);
        }
    }
    public function down(): void { Schema::dropIfExists('content'); }
};
