<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('orders') && !Schema::hasColumn('orders', 'special_instructions')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->text('special_instructions')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('orders') && Schema::hasColumn('orders', 'special_instructions')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropColumn('special_instructions');
            });
        }
    }
};
