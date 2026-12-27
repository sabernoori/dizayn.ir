<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('contact_messages', function (Blueprint $table) {
            $table->id();
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('company', 160)->nullable();
            $table->string('website', 250)->nullable();
            $table->string('phone', 16);
            $table->string('email', 254)->nullable();
            $table->text('message');
            $table->timestamp('created_at');
            $table->timestamp('telegram_sent_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_messages');
    }
};
