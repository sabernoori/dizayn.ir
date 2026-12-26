<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TestimonialController extends Controller
{
    public function __invoke(Request $request)
    {
        $slug = $request->validate(['project'=>'sometimes|required|alpha_dash:ascii|max:120'])['project'] ?? null;
        $query = DB::table('content')->whereNotNull('published');
        $projectId = null;
        if ($slug !== null) {
            $value = (clone $query)->where('published->group',2)->where('published->slug',$slug)->value('published');
            $project = json_decode($value ?? 'null',true);
            if (!$project || !($project['showReviews'] ?? true)) return response()->json([]);
            $projectId = $project['id'];
        }

        $reviews = $query->where('published->group',4)->pluck('published')
            ->map(fn($json)=>json_decode($json,true))
            ->filter(fn($r)=>$projectId===null || in_array($projectId,$r['projectSlugs']??[],true))
            ->sortBy(fn($r)=>$r['order']??0)
            ->map(fn($r)=>[
                'name'=>$r['values'][0],
                'role'=>$r['values'][1],
                'quote'=>$r['values'][2],
                'portrait'=>$r['image']??null,
            ])->values();
        return response()->json($reviews)->header('Cache-Control','no-cache');
    }
}
