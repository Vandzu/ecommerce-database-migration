<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Category;
use App\Models\Brand;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $categoryIds = Category::pluck('id')->toArray();
        $brandIds = Brand::pluck('id')->toArray();

        Product::factory()
            ->count(119000)
            ->make()
            ->each(function ($product) use ($categoryIds, $brandIds) {
                $product->category_id = fake()->randomElement($categoryIds);
                $product->brand_id = fake()->randomElement($brandIds);
                $product->save();
            });
    }
}
