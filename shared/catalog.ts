import type {
  ChefCharacter,
  ChefEmoteId,
  ChefEmoteMeta,
  CookingActionMeta,
  CosmeticCategory,
  CosmeticItem,
  CosmeticRarity,
  DisasterId,
  EquippedCosmetics,
  Ingredient,
  KitchenDisaster,
  LobbyChatPreset,
  Recipe,
  RecipeCategory,
} from './types.ts';

export const TOTAL_ROUNDS = 5;
export const MAX_PLAYERS_PER_ROOM = 3;
export const ROUND_REVEAL_SECONDS = 4;
export const COOKING_ROUND_SECONDS = 30;
export const ROUND_RESULTS_SECONDS = 6;
export const MAX_BOWL_SIZE = 6;

export const COOKING_ACTIONS: CookingActionMeta[] = [
  {
    id: 'chop',
    label: 'Chop',
    stationName: 'Cutting Board',
    shortHint: 'Tap CHOP when the blade hits the green center!',
    perfectFeedback: 'Perfect chop!',
    goodFeedback: 'Nice even slices!',
    oopsFeedback: 'Whoa, chunky veggies!',
  },
  {
    id: 'mix',
    label: 'Mix',
    stationName: 'Prep Counter',
    shortHint: 'Tap fast or hold to stir into the green zone!',
    perfectFeedback: 'Silky smooth mix!',
    goodFeedback: 'Nicely stirred!',
    oopsFeedback: 'Too much stirring!',
  },
  {
    id: 'fry',
    label: 'Fry',
    stationName: 'Cooking Pan',
    shortHint: 'Stop the heat meter in the golden sizzle zone!',
    perfectFeedback: 'Golden sizzle!',
    goodFeedback: 'Almost burned it!',
    oopsFeedback: 'Too hot, chef!',
  },
  {
    id: 'plate',
    label: 'Plate',
    stationName: 'Serving Plate',
    shortHint: 'Drag 3 ingredients onto the serving plate spots!',
    perfectFeedback: 'That looks delicious!',
    goodFeedback: 'Cute plating!',
    oopsFeedback: 'Chef, what are you doing?!',
  },
];

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Fast Food',
  'Desserts',
  'Drinks',
  'Main Dishes',
  'Indian Favorites',
  'Sweet Treats',
];

export const CHEF_CHARACTERS: ChefCharacter[] = [
  {
    id: 'mochi',
    name: 'Chef Mochi',
    role: 'Pastry Dynamo',
    motto: 'Frost first, ask questions later!',
    avatarPath: '/src/assets/images/chef_mochi_cartoon_v2_1797485664602.jpg',
    themeBg: '#FFD6E0',
    themeBorder: '#FF9BB6',
    accentHex: '#FF4D7D',
  },
  {
    id: 'yuzu',
    name: 'Chef Yuzu',
    role: 'Wok Whirlwind',
    motto: 'If it sizzles, it is probably fine.',
    avatarPath: '/src/assets/images/chef_yuzu_cartoon_v2_1797485666837.jpg',
    themeBg: '#CFF5E7',
    themeBorder: '#7CE0BE',
    accentHex: '#159A73',
  },
  {
    id: 'taro',
    name: 'Chef Taro',
    role: 'Sauce Alchemist',
    motto: 'Extra oregano fixes every mistake.',
    avatarPath: '/src/assets/images/chef_taro_cartoon_v2_1797485666430.jpg',
    themeBg: '#EAE0FF',
    themeBorder: '#BCA3FF',
    accentHex: '#7C4DFF',
  },
  {
    id: 'peach',
    name: 'Chef Peach',
    role: 'Grill Captain',
    motto: 'Oven mitts on, panic mode off!',
    avatarPath: '/src/assets/images/chef_peach_cartoon_v2_1797485667052.jpg',
    themeBg: '#FFE5D4',
    themeBorder: '#FFB38A',
    accentHex: '#F06A35',
  },
  {
    id: 'matcha',
    name: 'Chef Matcha',
    role: 'Fresh Prep Ace',
    motto: 'Precision chopping at chaotic speeds.',
    avatarPath: '/src/assets/images/chef_matcha_cartoon_v2_1797485667572.jpg',
    themeBg: '#FFF3B0',
    themeBorder: '#F4D35E',
    accentHex: '#D97706',
  },
];

export const INGREDIENTS: Ingredient[] = [
  // Bases, Breads & Grains
  { id: 'pizza_dough', name: 'Pizza Dough', category: 'bases', accentHex: '#B45309', cardBgHex: '#FEF2DC' },
  { id: 'burger_bun', name: 'Burger Bun', category: 'bases', accentHex: '#D97706', cardBgHex: '#FCECD2' },
  { id: 'bread', name: 'Bread Slices', category: 'bases', accentHex: '#A16207', cardBgHex: '#FCE8C8' },
  { id: 'flour', name: 'Flour', category: 'bases', accentHex: '#9A6B4C', cardBgHex: '#FAF0E6' },
  { id: 'pasta', name: 'Pasta', category: 'bases', accentHex: '#CA8A04', cardBgHex: '#FFF4C7' },
  { id: 'rice', name: 'Basmati Rice', category: 'bases', accentHex: '#475569', cardBgHex: '#F1F5F9' },
  { id: 'noodles', name: 'Noodles', category: 'bases', accentHex: '#C27803', cardBgHex: '#FFF0D1' },
  { id: 'dosa_batter', name: 'Dosa Batter', category: 'bases', accentHex: '#78716C', cardBgHex: '#F5F5F4' },
  { id: 'idli_batter', name: 'Idli Batter', category: 'bases', accentHex: '#64748B', cardBgHex: '#F8FAFC' },
  { id: 'pav_buns', name: 'Pav Buns', category: 'bases', accentHex: '#B45309', cardBgHex: '#FDECD5' },
  { id: 'flatbread', name: 'Flatbread Wrap', category: 'bases', accentHex: '#A16207', cardBgHex: '#FBF0DC' },
  { id: 'waffle_batter', name: 'Waffle Batter', category: 'bases', accentHex: '#D97706', cardBgHex: '#FFF5D6' },

  // Produce & Fruits
  { id: 'tomato', name: 'Tomato', category: 'produce', accentHex: '#E63946', cardBgHex: '#FFE3E6' },
  { id: 'potato', name: 'Potatoes', category: 'produce', accentHex: '#9A6B4C', cardBgHex: '#F6EBDC' },
  { id: 'onion', name: 'Onion', category: 'produce', accentHex: '#9333EA', cardBgHex: '#F3E8FF' },
  { id: 'garlic', name: 'Garlic', category: 'produce', accentHex: '#8C6D46', cardBgHex: '#F9F0E3' },
  { id: 'lettuce', name: 'Lettuce', category: 'produce', accentHex: '#15803D', cardBgHex: '#DCFCE7' },
  { id: 'mixed_veggies', name: 'Mixed Veggies', category: 'produce', accentHex: '#159A73', cardBgHex: '#D7F9EB' },
  { id: 'strawberry', name: 'Strawberries', category: 'produce', accentHex: '#E11D48', cardBgHex: '#FFDCE5' },
  { id: 'mango', name: 'Mango', category: 'produce', accentHex: '#EA580C', cardBgHex: '#FFE8D1' },
  { id: 'lemon', name: 'Lemon', category: 'produce', accentHex: '#CA8A04', cardBgHex: '#FFF6C2' },
  { id: 'apple', name: 'Apple', category: 'produce', accentHex: '#DC2626', cardBgHex: '#FFE4E6' },
  { id: 'banana', name: 'Banana', category: 'produce', accentHex: '#CA8A04', cardBgHex: '#FEF9C3' },
  { id: 'mint', name: 'Mint Leaves', category: 'produce', accentHex: '#159A73', cardBgHex: '#D6F7E8' },

  // Dairy, Protein & Cold
  { id: 'mozzarella', name: 'Mozzarella Cheese', category: 'dairy', accentHex: '#D97706', cardBgHex: '#FFF1C7' },
  { id: 'butter', name: 'Butter', category: 'dairy', accentHex: '#CA8A04', cardBgHex: '#FFF7CE' },
  { id: 'milk', name: 'Cold Milk', category: 'dairy', accentHex: '#2563EB', cardBgHex: '#E6F1FF' },
  { id: 'eggs', name: 'Eggs', category: 'dairy', accentHex: '#B45309', cardBgHex: '#FEF2DC' },
  { id: 'fresh_cream', name: 'Fresh Cream', category: 'dairy', accentHex: '#0284C7', cardBgHex: '#E0F2FE' },
  { id: 'whipped_cream', name: 'Whipped Cream', category: 'dairy', accentHex: '#DB2777', cardBgHex: '#FFE8F0' },
  { id: 'yogurt', name: 'Yogurt', category: 'dairy', accentHex: '#6366F1', cardBgHex: '#ECEBFF' },
  { id: 'paneer', name: 'Paneer', category: 'dairy', accentHex: '#475569', cardBgHex: '#F1F5F9' },
  { id: 'veggie_patty', name: 'Veggie Patty', category: 'dairy', accentHex: '#92400E', cardBgHex: '#F6E8DA' },
  { id: 'ice_cubes', name: 'Ice Cubes', category: 'dairy', accentHex: '#0284C7', cardBgHex: '#E0F7FF' },

  // Spices, Sauces & Condiments
  { id: 'tomato_sauce', name: 'Tomato Sauce', category: 'spices', accentHex: '#DC2626', cardBgHex: '#FFE0E0' },
  { id: 'oregano', name: 'Oregano', category: 'spices', accentHex: '#15803D', cardBgHex: '#DCFCE7' },
  { id: 'salt', name: 'Salt', category: 'spices', accentHex: '#475569', cardBgHex: '#F1F5F9' },
  { id: 'cooking_oil', name: 'Cooking Oil', category: 'spices', accentHex: '#CA8A04', cardBgHex: '#FEF3C7' },
  { id: 'ketchup', name: 'Ketchup', category: 'spices', accentHex: '#E11D48', cardBgHex: '#FFE2E6' },
  { id: 'soy_sauce', name: 'Soy Sauce', category: 'spices', accentHex: '#451A03', cardBgHex: '#EDE0D4' },
  { id: 'spices', name: 'Indian Spices', category: 'spices', accentHex: '#C2410C', cardBgHex: '#FFEDD5' },
  { id: 'chutney', name: 'Coconut Chutney', category: 'spices', accentHex: '#159A73', cardBgHex: '#DCFCE7' },
  { id: 'sambar', name: 'Sambar', category: 'spices', accentHex: '#B45309', cardBgHex: '#FEF3C7' },

  // Sweets & Drinks
  { id: 'sugar', name: 'Sugar', category: 'sweets', accentHex: '#DB2777', cardBgHex: '#FFE8F2' },
  { id: 'chocolate', name: 'Dark Chocolate', category: 'sweets', accentHex: '#5C3A21', cardBgHex: '#EFE4DC' },
  { id: 'choc_chips', name: 'Chocolate Chips', category: 'sweets', accentHex: '#6B4423', cardBgHex: '#EFE2D8' },
  { id: 'cocoa_powder', name: 'Cocoa Powder', category: 'sweets', accentHex: '#78350F', cardBgHex: '#F2E5DA' },
  { id: 'maple_syrup', name: 'Maple Syrup', category: 'sweets', accentHex: '#B45309', cardBgHex: '#FDE8CC' },
  { id: 'vanilla_ice_cream', name: 'Vanilla Ice Cream', category: 'sweets', accentHex: '#D97706', cardBgHex: '#FFF8E1' },
  { id: 'honey', name: 'Honey', category: 'sweets', accentHex: '#D97706', cardBgHex: '#FFF0C2' },
  { id: 'coffee_powder', name: 'Coffee Powder', category: 'sweets', accentHex: '#5C3A21', cardBgHex: '#EADFD7' },
  { id: 'chocolate_syrup', name: 'Chocolate Syrup', category: 'sweets', accentHex: '#451A03', cardBgHex: '#EAE0D8' },
  { id: 'sprinkles', name: 'Sprinkles', category: 'sweets', accentHex: '#EC4899', cardBgHex: '#FFE4F3' },
];

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((item) => [item.id, item])
);

export const RECIPES: Recipe[] = [
  // FAST FOOD (4)
  {
    id: 'cheese_pizza',
    name: 'Cheese Pizza',
    tagline: 'Crispy golden crust topped with tangy tomato sauce and melty mozzarella.',
    category: 'Fast Food',
    cuisineTag: 'Fast Food',
    difficulty: 1,
    steps: [
      'Stretch the pizza dough into a round base.',
      'Spread tomato sauce evenly and cover with mozzarella cheese.',
      'Sprinkle oregano on top and bake until bubbly.',
    ],
    requiredIngredients: ['pizza_dough', 'tomato_sauce', 'mozzarella', 'oregano'],
    bonusIngredient: 'garlic',
    decoyTrap: 'chocolate_syrup',
  },
  {
    id: 'veggie_burger',
    name: 'Veggie Burger',
    tagline: 'Toasted burger bun stacked with a crispy patty, crunchy lettuce, and cheese.',
    category: 'Fast Food',
    cuisineTag: 'Fast Food',
    difficulty: 1,
    steps: [
      'Toast the burger bun until lightly golden.',
      'Place the grilled veggie patty with lettuce and tomato.',
      'Melt mozzarella cheese on top and close the bun.',
    ],
    requiredIngredients: ['burger_bun', 'veggie_patty', 'lettuce', 'mozzarella'],
    bonusIngredient: 'tomato',
    decoyTrap: 'mango',
  },
  {
    id: 'grilled_sandwich',
    name: 'Grilled Sandwich',
    tagline: 'Buttery toasted bread slices filled with melted cheese and juicy tomato.',
    category: 'Fast Food',
    cuisineTag: 'Fast Food',
    difficulty: 1,
    steps: [
      'Spread butter on the outside of two bread slices.',
      'Layer mozzarella cheese and sliced tomato inside.',
      'Grill on a hot pan until crisp and golden brown.',
    ],
    requiredIngredients: ['bread', 'butter', 'mozzarella', 'tomato'],
    bonusIngredient: 'oregano',
    decoyTrap: 'coffee_powder',
  },
  {
    id: 'french_fries',
    name: 'French Fries',
    tagline: 'Hot, golden, crispy potato strips tossed in salt and served with ketchup.',
    category: 'Fast Food',
    cuisineTag: 'Fast Food',
    difficulty: 1,
    steps: [
      'Slice potatoes into thin, even strips.',
      'Fry in hot cooking oil until crisp and golden.',
      'Toss with salt and serve alongside ketchup.',
    ],
    requiredIngredients: ['potato', 'cooking_oil', 'salt', 'ketchup'],
    bonusIngredient: 'oregano',
    decoyTrap: 'whipped_cream',
  },

  // DESSERTS (4)
  {
    id: 'chocolate_brownies',
    name: 'Chocolate Brownies',
    tagline: 'Rich, fudgy baked chocolate squares with a crackly top.',
    category: 'Desserts',
    cuisineTag: 'Desserts',
    difficulty: 2,
    steps: [
      'Melt dark chocolate together with butter.',
      'Whisk in sugar and fold in flour gently.',
      'Bake in a square pan until fudgy in the center.',
    ],
    requiredIngredients: ['chocolate', 'butter', 'sugar', 'flour'],
    bonusIngredient: 'eggs',
    decoyTrap: 'paneer',
  },
  {
    id: 'chocolate_chip_cookies',
    name: 'Chocolate Chip Cookies',
    tagline: 'Warm, chewy cookies packed with melty chocolate chips.',
    category: 'Desserts',
    cuisineTag: 'Desserts',
    difficulty: 2,
    steps: [
      'Cream butter and sugar until soft and fluffy.',
      'Mix in flour and fold in chocolate chips.',
      'Scoop onto a tray and bake until edges turn golden.',
    ],
    requiredIngredients: ['flour', 'butter', 'sugar', 'choc_chips'],
    bonusIngredient: 'eggs',
    decoyTrap: 'soy_sauce',
  },
  {
    id: 'pancakes',
    name: 'Pancakes',
    tagline: 'Fluffy golden breakfast stack drizzled with sweet maple syrup.',
    category: 'Desserts',
    cuisineTag: 'Desserts',
    difficulty: 1,
    steps: [
      'Whisk flour, cold milk, and eggs into smooth batter.',
      'Pour onto a warm pan and flip when bubbles form.',
      'Stack high and drizzle with maple syrup.',
    ],
    requiredIngredients: ['flour', 'milk', 'eggs', 'maple_syrup'],
    bonusIngredient: 'butter',
    decoyTrap: 'tomato_sauce',
  },
  {
    id: 'chocolate_cake',
    name: 'Chocolate Cake',
    tagline: 'Soft, moist cocoa sponge cake made for celebrations.',
    category: 'Desserts',
    cuisineTag: 'Desserts',
    difficulty: 3,
    steps: [
      'Whisk flour, cocoa powder, and sugar in a bowl.',
      'Beat in eggs and butter until silky smooth.',
      'Bake until a toothpick comes out clean.',
    ],
    requiredIngredients: ['flour', 'cocoa_powder', 'sugar', 'eggs'],
    bonusIngredient: 'whipped_cream',
    decoyTrap: 'potato',
  },

  // DRINKS (4)
  {
    id: 'strawberry_milkshake',
    name: 'Strawberry Milkshake',
    tagline: 'Thick, frosty pink milkshake blended with sweet strawberries.',
    category: 'Drinks',
    cuisineTag: 'Drinks',
    difficulty: 1,
    steps: [
      'Blend fresh strawberries with cold milk.',
      'Add vanilla ice cream and sugar for creamy sweetness.',
      'Pour into a tall glass and top with whipped cream.',
    ],
    requiredIngredients: ['strawberry', 'milk', 'vanilla_ice_cream', 'sugar'],
    bonusIngredient: 'whipped_cream',
    decoyTrap: 'onion',
  },
  {
    id: 'mango_smoothie',
    name: 'Mango Smoothie',
    tagline: 'Sunny, velvety tropical smoothie bursting with ripe mango flavor.',
    category: 'Drinks',
    cuisineTag: 'Drinks',
    difficulty: 1,
    steps: [
      'Scoop sweet mango chunks into the blender.',
      'Add creamy yogurt, cold milk, and a swirl of honey.',
      'Blend until smooth and pour into a chilled cup.',
    ],
    requiredIngredients: ['mango', 'yogurt', 'milk', 'honey'],
    bonusIngredient: 'ice_cubes',
    decoyTrap: 'soy_sauce',
  },
  {
    id: 'fresh_lemonade',
    name: 'Fresh Lemonade',
    tagline: 'Crisp, tangy, ice-cold citrus refresher for hot kitchen days.',
    category: 'Drinks',
    cuisineTag: 'Drinks',
    difficulty: 1,
    steps: [
      'Squeeze fresh lemon juice into a pitcher.',
      'Stir in sugar until completely dissolved.',
      'Add ice cubes and top with fresh mint leaves.',
    ],
    requiredIngredients: ['lemon', 'sugar', 'ice_cubes', 'mint'],
    bonusIngredient: 'honey',
    decoyTrap: 'mozzarella',
  },
  {
    id: 'cold_coffee',
    name: 'Cold Coffee',
    tagline: 'Chilled cafe-style coffee shaken frothy with milk and ice.',
    category: 'Drinks',
    cuisineTag: 'Drinks',
    difficulty: 1,
    steps: [
      'Dissolve coffee powder and sugar with a splash of milk.',
      'Pour over plenty of ice cubes and cold milk.',
      'Shake or blend until thick and frothy.',
    ],
    requiredIngredients: ['coffee_powder', 'milk', 'sugar', 'ice_cubes'],
    bonusIngredient: 'vanilla_ice_cream',
    decoyTrap: 'ketchup',
  },

  // MAIN DISHES (4)
  {
    id: 'creamy_pasta',
    name: 'Creamy Pasta',
    tagline: 'Silky pasta ribbons coated in garlicky cream and melted cheese.',
    category: 'Main Dishes',
    cuisineTag: 'Main Dishes',
    difficulty: 2,
    steps: [
      'Boil pasta until tender and drain well.',
      'Simmer garlic in fresh cream and stir in mozzarella cheese.',
      'Toss the pasta in sauce and sprinkle oregano.',
    ],
    requiredIngredients: ['pasta', 'fresh_cream', 'garlic', 'mozzarella'],
    bonusIngredient: 'oregano',
    decoyTrap: 'strawberry',
  },
  {
    id: 'vegetable_biryani',
    name: 'Vegetable Biryani',
    tagline: 'Fragrant layered basmati rice cooked with veggies and aromatic spices.',
    category: 'Main Dishes',
    cuisineTag: 'Main Dishes',
    difficulty: 3,
    steps: [
      'Saute sliced onion and mixed veggies with Indian spices.',
      'Layer cooked basmati rice over the spiced vegetables.',
      'Steam covered with fresh mint leaves on top.',
    ],
    requiredIngredients: ['rice', 'mixed_veggies', 'spices', 'onion'],
    bonusIngredient: 'mint',
    decoyTrap: 'choc_chips',
  },
  {
    id: 'vegetable_fried_rice',
    name: 'Vegetable Fried Rice',
    tagline: 'Smoky wok-tossed rice with crisp veggies and savory soy sauce.',
    category: 'Main Dishes',
    cuisineTag: 'Main Dishes',
    difficulty: 2,
    steps: [
      'Stir-fry garlic and mixed veggies in a hot wok.',
      'Toss in cooked basmati rice on high heat.',
      'Splash with soy sauce and mix until evenly coated.',
    ],
    requiredIngredients: ['rice', 'mixed_veggies', 'soy_sauce', 'garlic'],
    bonusIngredient: 'onion',
    decoyTrap: 'maple_syrup',
  },
  {
    id: 'hakka_noodles',
    name: 'Hakka Noodles',
    tagline: 'Springy stir-fried noodles tossed with crunchy veggies and soy sauce.',
    category: 'Main Dishes',
    cuisineTag: 'Main Dishes',
    difficulty: 2,
    steps: [
      'Boil noodles until bouncy and toss with a drop of oil.',
      'Stir-fry garlic, onion, and mixed veggies quickly.',
      'Toss noodles together with soy sauce on high flame.',
    ],
    requiredIngredients: ['noodles', 'mixed_veggies', 'soy_sauce', 'garlic'],
    bonusIngredient: 'onion',
    decoyTrap: 'honey',
  },

  // INDIAN FAVORITES (4)
  {
    id: 'masala_dosa',
    name: 'Masala Dosa',
    tagline: 'Crispy golden crepe wrapped around warmly spiced potato filling.',
    category: 'Indian Favorites',
    cuisineTag: 'Indian Favorites',
    difficulty: 3,
    steps: [
      'Spread fermented dosa batter thin onto a hot griddle.',
      'Cook diced potatoes with onion and Indian spices.',
      'Spoon potato filling inside and fold crisp dosa.',
    ],
    requiredIngredients: ['dosa_batter', 'potato', 'onion', 'spices'],
    bonusIngredient: 'butter',
    decoyTrap: 'cocoa_powder',
  },
  {
    id: 'idli',
    name: 'Idli',
    tagline: 'Soft, pillowy steamed rice cakes served with chutney and hot sambar.',
    category: 'Indian Favorites',
    cuisineTag: 'Indian Favorites',
    difficulty: 2,
    steps: [
      'Pour idli batter into greased steaming molds.',
      'Steam for 10 minutes until soft and fluffy.',
      'Serve hot with coconut chutney and warm sambar.',
    ],
    requiredIngredients: ['idli_batter', 'chutney', 'sambar', 'salt'],
    bonusIngredient: 'butter',
    decoyTrap: 'ketchup',
  },
  {
    id: 'pav_bhaji',
    name: 'Pav Bhaji',
    tagline: 'Spiced mashed veggie curry served with buttery toasted pav buns.',
    category: 'Indian Favorites',
    cuisineTag: 'Indian Favorites',
    difficulty: 2,
    steps: [
      'Simmer mixed veggies and potatoes with Indian spices.',
      'Melt plenty of butter into the mashed bhaji.',
      'Toast pav buns in butter and serve hot.',
    ],
    requiredIngredients: ['pav_buns', 'mixed_veggies', 'butter', 'spices'],
    bonusIngredient: 'onion',
    decoyTrap: 'vanilla_ice_cream',
  },
  {
    id: 'paneer_roll',
    name: 'Paneer Roll',
    tagline: 'Warm flatbread wrapped around spiced grilled paneer and crisp onion.',
    category: 'Indian Favorites',
    cuisineTag: 'Indian Favorites',
    difficulty: 2,
    steps: [
      'Toss paneer cubes with Indian spices on a hot pan.',
      'Warm the flatbread wrap until soft and pliable.',
      'Fill with spiced paneer, onion, and roll up tight.',
    ],
    requiredIngredients: ['flatbread', 'paneer', 'onion', 'spices'],
    bonusIngredient: 'mint',
    decoyTrap: 'maple_syrup',
  },

  // SWEET TREATS (4)
  {
    id: 'fruit_salad',
    name: 'Fruit Salad',
    tagline: 'Fresh, colorful bowl of sweet seasonal fruits with a honey drizzle.',
    category: 'Sweet Treats',
    cuisineTag: 'Sweet Treats',
    difficulty: 1,
    steps: [
      'Chop crisp apple, banana, and sweet mango into bite-size pieces.',
      'Slice fresh strawberries and toss gently in a bowl.',
      'Drizzle honey and garnish with a mint leaf.',
    ],
    requiredIngredients: ['apple', 'banana', 'strawberry', 'mango'],
    bonusIngredient: 'honey',
    decoyTrap: 'soy_sauce',
  },
  {
    id: 'ice_cream_sundae',
    name: 'Ice Cream Sundae',
    tagline: 'Creamy vanilla scoops buried under chocolate syrup, cream, and sprinkles.',
    category: 'Sweet Treats',
    cuisineTag: 'Sweet Treats',
    difficulty: 1,
    steps: [
      'Scoop cold vanilla ice cream into a dessert cup.',
      'Pour glossy chocolate syrup and add whipped cream.',
      'Finish with colorful sprinkles and a strawberry.',
    ],
    requiredIngredients: ['vanilla_ice_cream', 'chocolate_syrup', 'whipped_cream', 'sprinkles'],
    bonusIngredient: 'strawberry',
    decoyTrap: 'garlic',
  },
  {
    id: 'chocolate_waffles',
    name: 'Chocolate Waffles',
    tagline: 'Crisp pocketed waffles coated in melted dark chocolate.',
    category: 'Sweet Treats',
    cuisineTag: 'Sweet Treats',
    difficulty: 2,
    steps: [
      'Pour waffle batter into a hot waffle iron with butter.',
      'Melt dark chocolate with sugar into a glossy glaze.',
      'Drizzle chocolate over warm waffles and top with berries.',
    ],
    requiredIngredients: ['waffle_batter', 'chocolate', 'butter', 'sugar'],
    bonusIngredient: 'strawberry',
    decoyTrap: 'spices',
  },
  {
    id: 'donuts',
    name: 'Donuts',
    tagline: 'Fluffy ring donuts dipped in sweet chocolate glaze and rainbow sprinkles.',
    category: 'Sweet Treats',
    cuisineTag: 'Sweet Treats',
    difficulty: 3,
    steps: [
      'Knead flour, sugar, and butter into soft donut dough.',
      'Cook rings until puffy and golden.',
      'Dip in chocolate syrup and shower with sprinkles.',
    ],
    requiredIngredients: ['flour', 'sugar', 'chocolate_syrup', 'sprinkles'],
    bonusIngredient: 'butter',
    decoyTrap: 'onion',
  },
];

export const KITCHEN_DISASTERS: KitchenDisaster[] = [
  {
    id: 'STOVE_FIRE',
    title: 'Stove Fire!',
    subtitle: 'Quick flare-up on the range—grab the extinguisher fast!',
    actionLabel: 'Spray Extinguisher',
    clicksNeeded: 5,
    durationMs: 7_000,
    bonusPoints: 25,
    penaltyPoints: 8,
    majorShake: true,
    effectHint: 'Tap the fire extinguisher 5 times before time runs out for +25 pts!',
    accentHex: '#FF4D7D',
  },
  {
    id: 'HUNGRY_PIGEON',
    title: 'Hungry Pigeon!',
    subtitle: 'A sneaky cartoon pigeon swooped into the kitchen!',
    actionLabel: 'Catch Pigeon',
    clicksNeeded: 1,
    durationMs: 6_500,
    bonusPoints: 25,
    penaltyPoints: 8,
    majorShake: false,
    effectHint: 'Time your net throw when the pigeon flies into the center ring!',
    accentHex: '#159A73',
  },
  {
    id: 'TOMATO_ATTACK',
    title: 'Tomato Attack!',
    subtitle: 'Three quick waves of rogue tomatoes are flying across the lanes!',
    actionLabel: 'Dodge Tomatoes',
    clicksNeeded: 3,
    durationMs: 7_000,
    bonusPoints: 25,
    penaltyPoints: 8,
    majorShake: true,
    effectHint: 'Dodge Left or Right to avoid 3 quick tomato waves (-4 pts per hit)!',
    accentHex: '#E11D48',
  },
  {
    id: 'BUTTER_SLIP',
    title: 'Butter Slip!',
    subtitle: 'A pat of melted butter slid onto the kitchen floor!',
    actionLabel: 'Hold Balance',
    clicksNeeded: 1,
    durationMs: 6_500,
    bonusPoints: 20,
    penaltyPoints: 8,
    majorShake: false,
    effectHint: 'Steady your chef in the center zone briefly—slipping causes a short 1.5s pause!',
    accentHex: '#D97706',
  },
  {
    id: 'BLENDER_EXPLOSION',
    title: 'Blender Explosion!',
    subtitle: 'The turbo blender is rattling without its lid!',
    actionLabel: 'Lock Lid',
    clicksNeeded: 1,
    durationMs: 6_500,
    bonusPoints: 25,
    penaltyPoints: 8,
    majorShake: true,
    effectHint: 'Hit STOP inside the green zone to lock the lid for +25 pts!',
    accentHex: '#7C4DFF',
  },
  {
    id: 'POWER_OUTAGE',
    title: 'Power Outage!',
    subtitle: 'Brief blackout—spot the matching ingredient silhouette!',
    actionLabel: 'Spot Silhouette',
    clicksNeeded: 1,
    durationMs: 7_000,
    bonusPoints: 25,
    penaltyPoints: 8,
    majorShake: false,
    effectHint: 'Identify the matching ingredient silhouette to flip the lights back on!',
    accentHex: '#475569',
  },
];

export const DISASTER_MAP: Record<DisasterId, KitchenDisaster> = Object.fromEntries(
  KITCHEN_DISASTERS.map((d) => [d.id, d])
) as Record<DisasterId, KitchenDisaster>;

export const CHEF_MAP: Record<string, ChefCharacter> = Object.fromEntries(
  CHEF_CHARACTERS.map((c) => [c.id, c])
);

export const DAILY_LOGIN_COINS = 50;
export const EMOTE_COOLDOWN_MS = 2500;
export const EMOTE_DISPLAY_MS = 2800;

export const DEFAULT_EQUIPPED_COSMETICS: EquippedCosmetics = {
  hat: 'chef_hat',
  outfit: 'classic_uniform',
  apron: null,
  accessory: null,
  face: 'happy',
};

export const COSMETIC_CATEGORY_LABELS: Array<{ id: CosmeticCategory; label: string }> = [
  { id: 'hat', label: 'Hats' },
  { id: 'outfit', label: 'Outfits' },
  { id: 'apron', label: 'Aprons' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'face', label: 'Faces' },
];

export const RARITY_META: Record<
  CosmeticRarity,
  { label: string; bgHex: string; textHex: string; borderHex: string }
> = {
  common: {
    label: 'Common',
    bgHex: '#F1F5F9',
    textHex: '#334155',
    borderHex: '#94A3B8',
  },
  rare: {
    label: 'Rare',
    bgHex: '#E0F2FE',
    textHex: '#0369A1',
    borderHex: '#38BDF8',
  },
  epic: {
    label: 'Epic',
    bgHex: '#EAE0FF',
    textHex: '#6D28D9',
    borderHex: '#A78BFA',
  },
  legendary: {
    label: 'Legendary',
    bgHex: '#FFF3B0',
    textHex: '#B45309',
    borderHex: '#F59E0B',
  },
};

export const COSMETIC_ITEMS: CosmeticItem[] = [
  // HATS
  {
    id: 'chef_hat',
    name: 'Classic Toque',
    category: 'hat',
    rarity: 'common',
    description: 'Fluffy tall white chef hat crisp out of the laundry.',
    previewHex: '#FFFDF8',
    unlock: { type: 'starter' },
  },
  {
    id: 'strawberry_hat',
    name: 'Strawberry Hat',
    category: 'hat',
    rarity: 'epic',
    description: 'Juicy berry cap crowned with sweet little green leaves.',
    previewHex: '#FFD6E0',
    unlock: { type: 'coins', cost: 165 },
  },
  {
    id: 'bunny_ears',
    name: 'Bunny Ears',
    category: 'hat',
    rarity: 'rare',
    description: 'Floppy pastel rabbit ears that bounce while chopping!',
    previewHex: '#FFE5EC',
    unlock: { type: 'coins', cost: 120 },
  },
  {
    id: 'flower_crown',
    name: 'Flower Crown',
    category: 'hat',
    rarity: 'epic',
    description: 'Garden blossoms woven for calm hands during kitchen chaos.',
    previewHex: '#DCFCE7',
    unlock: {
      type: 'achievement',
      achievementId: 'disaster_tamer',
      requirementLabel: 'Survive 3 disasters in one match',
    },
  },
  {
    id: 'bear_hood',
    name: 'Bear Hood',
    category: 'hat',
    rarity: 'legendary',
    description: 'Cozy teddy bear ears worn by undisputed Kitchen Champions.',
    previewHex: '#FDE8CC',
    unlock: {
      type: 'achievement',
      achievementId: 'supreme_champion',
      requirementLabel: 'Win 1st Place in a 3-player match',
    },
  },

  // OUTFITS
  {
    id: 'classic_uniform',
    name: 'Chef Uniform',
    category: 'outfit',
    rarity: 'common',
    description: 'Double-breasted crisp bistro jacket with brass buttons.',
    previewHex: '#F8FAFC',
    unlock: { type: 'starter' },
  },
  {
    id: 'pastel_hoodie',
    name: 'Pastel Hoodie',
    category: 'outfit',
    rarity: 'rare',
    description: 'Mint-and-lavender cozy hoodie built for frantic plating.',
    previewHex: '#CFF5E7',
    unlock: { type: 'coins', cost: 110 },
  },
  {
    id: 'strawberry_outfit',
    name: 'Strawberry Outfit',
    category: 'outfit',
    rarity: 'epic',
    description: 'Berry-spotted tunic with a scalloped cream collar.',
    previewHex: '#FFD6E0',
    unlock: { type: 'coins', cost: 190 },
  },
  {
    id: 'dinosaur_suit',
    name: 'Dinosaur Suit',
    category: 'outfit',
    rarity: 'legendary',
    description: 'Tiny green dino spikes & tail—zero intimidation, maximum cute.',
    previewHex: '#BBF7D0',
    unlock: { type: 'coins', cost: 280 },
  },

  // APRONS
  {
    id: 'pizza_apron',
    name: 'Pizza Apron',
    category: 'apron',
    rarity: 'common',
    description: 'Cheesy slice pattern that hides emergency tomato splatters.',
    previewHex: '#FEF3C7',
    unlock: { type: 'coins', cost: 70 },
  },
  {
    id: 'heart_apron',
    name: 'Heart Apron',
    category: 'apron',
    rarity: 'rare',
    description: 'Baked with love and stitched with candy-pink pockets.',
    previewHex: '#FFE4EC',
    unlock: { type: 'coins', cost: 105 },
  },
  {
    id: 'cat_apron',
    name: 'Cat Apron',
    category: 'apron',
    rarity: 'epic',
    description: 'Whiskered kitty pocket apron for purr-fect recipe timing.',
    previewHex: '#EAE0FF',
    unlock: { type: 'coins', cost: 150 },
  },
  {
    id: 'rainbow_apron',
    name: 'Rainbow Apron',
    category: 'apron',
    rarity: 'legendary',
    description: 'Sparkling pastel stripes awarded to kitchen award winners.',
    previewHex: '#FFF3B0',
    unlock: {
      type: 'achievement',
      achievementId: 'award_winner',
      requirementLabel: 'Earn any Kitchen Achievement Award',
    },
  },

  // ACCESSORIES
  {
    id: 'glasses',
    name: 'Round Glasses',
    category: 'accessory',
    rarity: 'common',
    description: 'Smart bakery frames for spotting decoy traps immediately.',
    previewHex: '#E0F2FE',
    unlock: { type: 'coins', cost: 55 },
  },
  {
    id: 'bows',
    name: 'Ribbon Bow',
    category: 'accessory',
    rarity: 'common',
    description: 'Cheery strawberry bow tie pinned right under the collar.',
    previewHex: '#FFD6E0',
    unlock: { type: 'coins', cost: 60 },
  },
  {
    id: 'scarves',
    name: 'Chef Scarf',
    category: 'accessory',
    rarity: 'rare',
    description: 'Cozy striped bistro neckerchief for breezy prep shifts.',
    previewHex: '#FFE5D4',
    unlock: { type: 'coins', cost: 95 },
  },
  {
    id: 'tiny_backpack',
    name: 'Tiny Backpack',
    category: 'accessory',
    rarity: 'epic',
    description: 'Mini pastel pantry pack strapped cleanly behind the shoulders.',
    previewHex: '#DDD6FE',
    unlock: { type: 'coins', cost: 175 },
  },

  // FACES
  {
    id: 'happy',
    name: 'Happy Sparkle',
    category: 'face',
    rarity: 'common',
    description: 'Rosy cheeks and bright joyful cheer.',
    previewHex: '#FFF3B0',
    unlock: { type: 'starter' },
  },
  {
    id: 'sleepy',
    name: 'Sleepy Yawn',
    category: 'face',
    rarity: 'common',
    description: 'Cozy half-lidded eyes from baking croissants at 4 AM.',
    previewHex: '#E0E7FF',
    unlock: { type: 'coins', cost: 40 },
  },
  {
    id: 'shocked',
    name: 'Shocked Gasp',
    category: 'face',
    rarity: 'common',
    description: 'Wide-eyed surprise when a pigeon steals your cheese.',
    previewHex: '#FFE4E6',
    unlock: { type: 'coins', cost: 45 },
  },
  {
    id: 'excited',
    name: 'Starry Excited',
    category: 'face',
    rarity: 'rare',
    description: 'Twinkling star eyes locked onto a Michelin Miracle.',
    previewHex: '#FEF08A',
    unlock: { type: 'coins', cost: 85 },
  },
  {
    id: 'silly',
    name: 'Silly Wink',
    category: 'face',
    rarity: 'rare',
    description: 'Playful wink & tongue-out grin after finishing your first match!',
    previewHex: '#CFF5E7',
    unlock: {
      type: 'achievement',
      achievementId: 'first_match',
      requirementLabel: 'Complete 1 full 5-round match',
    },
  },
];

export const COSMETIC_MAP: Record<string, CosmeticItem> = Object.fromEntries(
  COSMETIC_ITEMS.map((item) => [item.id, item])
);

export const STARTER_COSMETIC_IDS: string[] = COSMETIC_ITEMS.filter(
  (item) => item.unlock.type === 'starter'
).map((item) => item.id);

export const CHEF_EMOTES: ChefEmoteMeta[] = [
  { id: 'wave', label: 'Wave', bubbleText: '👋 Hi Chefs!', accentHex: '#0284C7', bgHex: '#E0F2FE' },
  { id: 'laugh', label: 'Laugh', bubbleText: '😂 Haha!', accentHex: '#D97706', bgHex: '#FFF3B0' },
  { id: 'dance', label: 'Dance', bubbleText: '💃 Groove!', accentHex: '#7C4DFF', bgHex: '#EAE0FF' },
  { id: 'cry', label: 'Cry', bubbleText: '😭 Nooo!', accentHex: '#2563EB', bgHex: '#DBEAFE' },
  { id: 'shocked', label: 'Shocked', bubbleText: '😱 Whaaat?!', accentHex: '#DC2626', bgHex: '#FFE4E6' },
  { id: 'facepalm', label: 'Facepalm', bubbleText: '🤦 Oops...', accentHex: '#92400E', bgHex: '#FDE68A' },
  { id: 'heart', label: 'Heart', bubbleText: '💖 Yum!', accentHex: '#FF4D7D', bgHex: '#FFD6E0' },
];

export const CHEF_EMOTE_MAP: Record<ChefEmoteId, ChefEmoteMeta> = Object.fromEntries(
  CHEF_EMOTES.map((e) => [e.id, e])
) as Record<ChefEmoteId, ChefEmoteMeta>;

export const LOBBY_COUNTDOWN_SECONDS = 4;
export const LOBBY_CHAT_COOLDOWN_MS = 1200;
export const LOBBY_CHAT_BUBBLE_MS = 3400;

export const LOBBY_CHAT_PRESETS: LobbyChatPreset[] = [
  {
    id: 'lets_cook',
    text: "Let's cook!",
    emoji: '🍳',
    accentHex: '#D97706',
    bgHex: '#FFF3B0',
  },
  {
    id: 'im_hungry',
    text: "I'm hungry!",
    emoji: '😋',
    accentHex: '#FF4D7D',
    bgHex: '#FFD6E0',
  },
  {
    id: 'ready_chef',
    text: 'Ready, chef!',
    emoji: '🫡',
    accentHex: '#159A73',
    bgHex: '#CFF5E7',
  },
  {
    id: 'my_kitchen',
    text: 'This kitchen is mine!',
    emoji: '👑',
    accentHex: '#7C4DFF',
    bgHex: '#EAE0FF',
  },
  {
    id: 'dont_burn',
    text: "Please don't burn the food!",
    emoji: '🔥',
    accentHex: '#EA580C',
    bgHex: '#FFE5D4',
  },
  {
    id: 'where_pizza',
    text: 'Where is my pizza?',
    emoji: '🍕',
    accentHex: '#0284C7',
    bgHex: '#E0F2FE',
  },
];

export const LOBBY_CHAT_PRESET_MAP: Record<string, LobbyChatPreset> = Object.fromEntries(
  LOBBY_CHAT_PRESETS.map((p) => [p.id, p])
);
