<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'table_id',
        'customer_name',
        'customer_phone',
        'total_amount',
        'status',
        'preparing_at',
        'ready_at',
        'completed_at',
        'estimated_preparation_minutes',
        'payment_method',
        'payment_status',
        'transaction_id',
        'paid_at',
        'picked_up_by',
        'picked_up_at',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function restaurantTable(): BelongsTo
    {
        return $this->belongsTo(RestaurantTable::class, 'table_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'picked_up_by');
    }

    protected function casts(): array
    {
        return [
            'preparing_at' => 'datetime',
            'ready_at' => 'datetime',
            'completed_at' => 'datetime',
            'paid_at' => 'datetime',
            'picked_up_at' => 'datetime',
        ];
    }
}
