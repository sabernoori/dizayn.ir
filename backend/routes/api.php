<?php

use App\Http\Controllers\TestimonialController;
use Illuminate\Support\Facades\Route;

Route::get('testimonials', TestimonialController::class);

Route::get('contact/challenge', [\App\Http\Controllers\ContactController::class, 'challenge'])->middleware('throttle:30,1');
Route::post('contact', [\App\Http\Controllers\ContactController::class, 'store'])->middleware('throttle:4,1');
