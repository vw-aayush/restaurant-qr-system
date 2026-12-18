<?php

use App\Models\RestaurantTable;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Column pehla thi hoy to pharithi na banave
        Schema::table('restaurant_tables', function (Blueprint $table) {
            if (!Schema::hasColumn('restaurant_tables', 'qr_created_at')) {
                $table->timestamp('qr_created_at')->nullable();
            }

            if (!Schema::hasColumn('restaurant_tables', 'qr_regenerated_at')) {
                $table->timestamp('qr_regenerated_at')->nullable();
            }
        });

        // Juna tables mate QR created = table created
        RestaurantTable::query()->whereNull('qr_created_at')->each(function ($table) {
            $table->forceFill(['qr_created_at' => $table->created_at])->saveQuietly();
        });
    }

    public function down(): void
    {
        Schema::table('restaurant_tables', function (Blueprint $table) {
            $table->dropColumn(['qr_created_at', 'qr_regenerated_at']);
        });
    }
};
