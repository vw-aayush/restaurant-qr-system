<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RestaurantTable extends Model
{
    protected $fillable = [
        'table_number',
        'table_name',
        'qr_token',
        'status',
        'qr_created_at',
        'qr_regenerated_at',
    ];

    protected $casts = [
        'qr_created_at' => 'datetime',
        'qr_regenerated_at' => 'datetime',
    ];

    public function sessions(): HasMany
    {
        return $this->hasMany(
            RestaurantTableSession::class,
            'table_id'
        );
    }
}
