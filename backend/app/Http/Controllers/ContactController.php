<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class ContactController extends Controller
{
    public function challenge()
    {
        return response()->json(['token' => Crypt::encryptString(time().':'.Str::uuid())])
            ->header('Cache-Control', 'no-store');
    }

    public function store(Request $request)
    {
        $rawPhone = $request->input('phone', '');
        $phone = strtr(is_string($rawPhone) ? $rawPhone : '', array_combine(
            preg_split('//u', '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', -1, PREG_SPLIT_NO_EMPTY),
            str_split('01234567890123456789')
        ));
        $request->merge(['phone' => preg_replace('/[\s().-]/u', '', $phone)]);
        $message = $request->validate([
            'first_name' => 'required|string|max:80',
            'last_name' => 'required|string|max:80',
            'company' => 'nullable|string|max:160',
            'website' => 'nullable|string|max:250',
            'phone' => ['required','regex:/^\+?[0-9]{8,15}$/D'],
            'email' => 'nullable|email:rfc|max:254',
            'message' => 'required|string|max:1500',
            'homepage' => 'prohibited',
            'token' => 'required|string|max:1024',
        ]);
        try {
            [$issued, $nonce] = explode(':', Crypt::decryptString($message['token']), 2);
        } catch (Throwable) {
            abort(422, 'فرم منقضی شده. صفحه را تازه کنید.');
        }
        $age = time() - (int) $issued;
        abort_if($age < 2 || $age > 7200, 422, 'فرم هنوز آماده نیست یا منقضی شده است.');
        abort_unless(Cache::add('contact-form:'.$nonce, true, 7200), 422, 'این فرم قبلاً ارسال شده است.');
        unset($message['homepage'], $message['token']);
        $id = DB::table('contact_messages')->insertGetId([
            ...$message, 'created_at' => now(),
        ]);
        $bot = config('services.telegram.bot_token');
        $chat = config('services.telegram.chat_id');
        if ($bot && $chat) {
            $lines = ["پیام سایت #$id"];
            foreach (['first_name'=>'نام','last_name'=>'نام خانوادگی','company'=>'شرکت','website'=>'نشانی کسب‌وکار','phone'=>'شماره','email'=>'ایمیل','message'=>'پیام'] as $key=>$label) {
                if (!empty($message[$key])) $lines[] = $label.': '.$message[$key];
            }
            try {
                $response = Http::timeout(5)->post("https://api.telegram.org/bot{$bot}/sendMessage", [
                    'chat_id'=>$chat, 'text'=>implode("\n", $lines),
                    'link_preview_options'=>['is_disabled'=>true],
                ]);
                if ($response->successful() && $response->json('ok') === true) {
                    DB::table('contact_messages')->where('id', $id)->update(['telegram_sent_at'=>now()]);
                }
            } catch (Throwable) {
                // The message remains available in the database even if Telegram is unreachable.
            }
        }

        return response()->json(['received'=>true], 201);
    }
}
