<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class ProjectMediaController extends Controller
{
    public function __invoke(Request $request)
    {
        $data = $request->validate([
            'upload'=>'required|uuid', 'part'=>'required|integer|min:0|max:127',
            'count'=>'required|integer|min:1|max:128','chunk'=>'required|file|max:4096'
        ]);
        $path = storage_path('app/private/video/'.$request->user()->id.'/'.$data['upload']);
        File::ensureDirectoryExists($path);
        $part = (int)$data['part'];
        $count = (int)$data['count'];
        abort_if($part >= $count,422);
        $request->file('chunk')->move($path,(string)$part);
        if ($part+1 !== $count) return ['received'=>$part];
        $temp = $path.'/combined';
        $out = fopen($temp,'wb');
        try {
            for ($i=0;$i<$count;$i++) {
                abort_unless(is_file($path.'/'.$i),422,'بخشی از ویدئو دریافت نشد.');
                $in = fopen($path.'/'.$i,'rb');
                abort_if(stream_copy_to_stream($in,$out)!==filesize($path.'/'.$i),500);
                fclose($in);
            }
        } finally {
            fclose($out);
        }
        $extension = match (mime_content_type($temp)) {
            'video/mp4'=>'mp4', 'video/webm'=>'webm', default=>null
        };
        abort_unless($extension,422,'فرمت ویدئو باید MP4 یا WebM باشد.');
        $name = Str::uuid().'.'.$extension;
        abort_unless(rename($temp,base_path('../public/images/'.$name)),500);
        File::deleteDirectory($path);
        return ['src'=>'/images/'.$name];
    }
}
