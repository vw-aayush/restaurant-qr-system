<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\FoodCategory;

class FoodItem extends Model
{
    protected $fillable = [
        'category_id',
        'name',
        'description',
        'price',
        'image',
        'is_available',
    ];

    // Food item belongs to one category
    public function category()
    {
        return $this->belongsTo(FoodCategory::class, 'category_id');
    }
}