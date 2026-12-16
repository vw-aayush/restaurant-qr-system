<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderExtraItem extends Model
{
    protected $fillable = [
        'order_id',
        'extra_item_id',
        'item_name',
        'price',
        'quantity',
        'subtotal',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function extraItem(): BelongsTo
    {
        return $this->belongsTo(ExtraItem::class);
    }
}

