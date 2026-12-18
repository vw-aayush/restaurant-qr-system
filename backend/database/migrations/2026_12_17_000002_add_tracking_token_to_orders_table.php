<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Column pehla thi hoy to pharithi na banave
        if (Schema::hasColumn('orders', 'tracking_token')) {
            return;
        }

        Schema::table('orders', function (Blueprint $table) {
            // Customer tracking link mate secret token
            $table->string('tracking_token', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        if (!Schema::hasColumn('orders', 'tracking_token')) {
            return;
        }

        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['tracking_token']);
            $table->dropColumn('tracking_token');
        });
    }
};
