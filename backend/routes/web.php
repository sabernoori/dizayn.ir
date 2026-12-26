<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ContentController;

Route::prefix('cms')->group(function () {
    Route::get('session', fn () => ['token'=>csrf_token(), 'user'=>Auth::user()?->email]);
    Route::post('login', function (Request $request) {
        $credentials = $request->validate(['email'=>'required|email','password'=>'required|string']);
        abort_unless(Auth::attempt($credentials), 422, 'ایمیل یا رمز عبور اشتباه است.');
        $request->session()->regenerate();
        return ['token'=>csrf_token(), 'user'=>Auth::user()->email];
    })->middleware('throttle:6,1');

    Route::middleware('auth')->group(function () {
        Route::post('logout', function (Request $request) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            return ['token'=>csrf_token(),'user'=>null];
        });
        Route::get('content', [ContentController::class,'index']);
        Route::post('content', [ContentController::class,'save']);
        Route::post('video', \App\Http\Controllers\ProjectMediaController::class);
        Route::post('image', [ContentController::class,'image']);
    });
});
