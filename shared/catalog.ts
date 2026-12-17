import type {
  AchievementDefinition,
  ChefCharacter,
  ChefEmoteId,
  ChefEmoteMeta,
  ChefLevelMeta,
  CookingActionMeta,
  CosmeticCategory,
  CosmeticItem,
  CosmeticRarity,
  DisasterId,
  EquippedCosmetics,
  Ingredient,
  KitchenDisaster,
  LobbyChatPreset,
  MissionDefinition,
  Recipe,
  RecipeCategory,
  RoomGameConfig,
  SeasonalEventId,
  SeasonalEventMeta,
  SpecialGameModeId,
  SpecialGameModeMeta,
  SpectatorReactionId,
  SpectatorReactionMeta,
  StreakMilestoneDefinition,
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

export const SEASONAL_RECIPES: Recipe[] = [
  // HALLOWEEN KITCHEN
  {
    id: 'pumpkin_spook_soup',
    name: 'Spooky Pumpkin Soup',
    tagline: 'Velvety cauldron soup with a toasted garlic float!',
    category: 'Main Dishes',
    cuisineTag: 'Halloween Kitchen',
    difficulty: 2,
    steps: ['Simmer roasted veggies in butter.', 'Blend with cream and spice.', 'Float crunchy garlic croutons.'],
    requiredIngredients: ['tomato', 'butter', 'fresh_cream', 'garlic'],
    bonusIngredient: 'oregano',
    decoyTrap: 'sprinkles',
    seasonalEventId: 'halloween_kitchen',
  },
  {
    id: 'monster_cupcakes',
    name: 'Monster Cupcakes',
    tagline: 'Spooky green-frosted treats topped with candy eyeballs!',
    category: 'Sweet Treats',
    cuisineTag: 'Halloween Kitchen',
    difficulty: 2,
    steps: ['Whisk flour, sugar, and chocolate.', 'Bake tall cupcake domes.', 'Pipe sprinkles & sweet berry glaze.'],
    requiredIngredients: ['flour', 'sugar', 'chocolate_syrup', 'sprinkles'],
    bonusIngredient: 'strawberry',
    decoyTrap: 'garlic',
    seasonalEventId: 'halloween_kitchen',
  },
  {
    id: 'ghost_cookies',
    name: 'Ghost Sugar Cookies',
    tagline: 'Boo! Crisp sugar cookies dipped in vanilla icing!',
    category: 'Desserts',
    cuisineTag: 'Halloween Kitchen',
    difficulty: 1,
    steps: ['Cream butter, egg, and sugar.', 'Cut friendly ghost silhouettes.', 'Frost with vanilla ice cream sheen.'],
    requiredIngredients: ['flour', 'butter', 'sugar', 'eggs'],
    bonusIngredient: 'vanilla_ice_cream',
    decoyTrap: 'spices',
    seasonalEventId: 'halloween_kitchen',
  },
  // WINTER FESTIVAL
  {
    id: 'cozy_hot_chocolate',
    name: 'Cozy Hot Chocolate',
    tagline: 'Steaming cocoa mug crowned with whipped cream!',
    category: 'Drinks',
    cuisineTag: 'Winter Festival',
    difficulty: 1,
    steps: ['Steam fresh milk in the pot.', 'Melt dark chocolate & sugar.', 'Crown with snowy whipped cream.'],
    requiredIngredients: ['milk', 'chocolate_syrup', 'sugar', 'whipped_cream'],
    bonusIngredient: 'sprinkles',
    decoyTrap: 'garlic',
    seasonalEventId: 'winter_festival',
  },
  {
    id: 'gingerbread_cookies',
    name: 'Gingerbread Cookies',
    tagline: 'Warm spiced holiday cookies baked golden crisp!',
    category: 'Desserts',
    cuisineTag: 'Winter Festival',
    difficulty: 2,
    steps: ['Fold spice mix into flour & honey.', 'Roll dough and bake.', 'Decorate with bright frosting.'],
    requiredIngredients: ['flour', 'butter', 'spices', 'honey'],
    bonusIngredient: 'sugar',
    decoyTrap: 'onion',
    seasonalEventId: 'winter_festival',
  },
  {
    id: 'snowman_pancakes',
    name: 'Snowman Pancakes',
    tagline: 'Fluffy stacked winter pancakes with maple drizzle!',
    category: 'Desserts',
    cuisineTag: 'Winter Festival',
    difficulty: 2,
    steps: ['Whisk flour, milk, and egg batter.', 'Griddle 3 snowy pancake tiers.', 'Drizzle warm maple butter.'],
    requiredIngredients: ['flour', 'milk', 'eggs', 'maple_syrup'],
    bonusIngredient: 'strawberry',
    decoyTrap: 'soy_sauce',
    seasonalEventId: 'winter_festival',
  },
  // VALENTINE'S KITCHEN
  {
    id: 'heart_cookies',
    name: 'Heart Sugar Cookies',
    tagline: 'Ruby strawberry glaze baked with extra kitchen love!',
    category: 'Desserts',
    cuisineTag: "Valentine's Kitchen",
    difficulty: 1,
    steps: ['Mix butter, flour, and sugar.', 'Stamp sweet heart cookies.', 'Gloss with crushed strawberry icing.'],
    requiredIngredients: ['flour', 'butter', 'sugar', 'strawberry'],
    bonusIngredient: 'sprinkles',
    decoyTrap: 'garlic',
    seasonalEventId: 'valentines_kitchen',
  },
  {
    id: 'strawberry_love_parfait',
    name: 'Strawberry Love Parfait',
    tagline: 'Layered berries, sweet cream, and chocolate drizzle!',
    category: 'Sweet Treats',
    cuisineTag: "Valentine's Kitchen",
    difficulty: 2,
    steps: ['Whip cream and vanilla ice cream.', 'Fold in ripe strawberries.', 'Finish with cocoa ribbons.'],
    requiredIngredients: ['strawberry', 'fresh_cream', 'sugar', 'chocolate_syrup'],
    bonusIngredient: 'honey',
    decoyTrap: 'onion',
    seasonalEventId: 'valentines_kitchen',
  },
  {
    id: 'pink_love_smoothie',
    name: 'Pink Berry Smoothie',
    tagline: 'Blended strawberry milk swirled with yogurt!',
    category: 'Drinks',
    cuisineTag: "Valentine's Kitchen",
    difficulty: 1,
    steps: ['Toss fresh berries and yogurt.', 'Pour chilled milk & honey.', 'Blend silky pink perfection.'],
    requiredIngredients: ['strawberry', 'yogurt', 'milk', 'honey'],
    bonusIngredient: 'vanilla_ice_cream',
    decoyTrap: 'spices',
    seasonalEventId: 'valentines_kitchen',
  },
  // SUMMER PARTY
  {
    id: 'sunny_mango_smoothie',
    name: 'Sunny Mango Smoothie',
    tagline: 'Tropical chilled mango blended with sweet yogurt!',
    category: 'Drinks',
    cuisineTag: 'Summer Party',
    difficulty: 1,
    steps: ['Dice juicy golden mango.', 'Add creamy yogurt & milk.', 'Blend bright sunshine!'],
    requiredIngredients: ['mango', 'yogurt', 'milk', 'sugar'],
    bonusIngredient: 'mint',
    decoyTrap: 'garlic',
    seasonalEventId: 'summer_party',
  },
  {
    id: 'fruit_popsicles',
    name: 'Beach Fruit Popsicles',
    tagline: 'Icy berry-mango pops stamped for sunny boardwalks!',
    category: 'Sweet Treats',
    cuisineTag: 'Summer Party',
    difficulty: 1,
    steps: ['Mash mango, strawberry & lemon.', 'Swirl sweet honey juice.', 'Freeze solid on beech sticks.'],
    requiredIngredients: ['mango', 'strawberry', 'lemon', 'honey'],
    bonusIngredient: 'mint',
    decoyTrap: 'soy_sauce',
    seasonalEventId: 'summer_party',
  },
  {
    id: 'boardwalk_sundae',
    name: 'Beach Sundae Cup',
    tagline: 'Double vanilla scoops with berry & fudge waves!',
    category: 'Desserts',
    cuisineTag: 'Summer Party',
    difficulty: 2,
    steps: ['Scoop chilled vanilla ice cream.', 'Ladle rich chocolate syrup.', 'Scatter colorful sparkles.'],
    requiredIngredients: ['vanilla_ice_cream', 'chocolate_syrup', 'strawberry', 'sprinkles'],
    bonusIngredient: 'fresh_cream',
    decoyTrap: 'garlic',
    seasonalEventId: 'summer_party',
  },
  // BIRTHDAY CELEBRATION
  {
    id: 'confetti_birthday_cake',
    name: 'Confetti Birthday Cake',
    tagline: 'Three fluffy tiers bursting with rainbow sprinkles!',
    category: 'Desserts',
    cuisineTag: 'Birthday Celebration',
    difficulty: 3,
    steps: ['Cream butter, sugar, eggs & flour.', 'Bake tall celebration sponges.', 'Coat in frosting & confetti sprinkles.'],
    requiredIngredients: ['flour', 'eggs', 'sugar', 'sprinkles'],
    bonusIngredient: 'strawberry',
    decoyTrap: 'spices',
    seasonalEventId: 'birthday_celebration',
  },
  {
    id: 'party_berry_shake',
    name: 'Party Confetti Shake',
    tagline: 'Frosty birthday milkshake topped with sprinkles!',
    category: 'Drinks',
    cuisineTag: 'Birthday Celebration',
    difficulty: 1,
    steps: ['Blend ice cream, milk & cream.', 'Swirl strawberry confetti.', 'Top with party sprinkles!'],
    requiredIngredients: ['vanilla_ice_cream', 'milk', 'fresh_cream', 'sprinkles'],
    bonusIngredient: 'chocolate_syrup',
    decoyTrap: 'onion',
    seasonalEventId: 'birthday_celebration',
  },
  {
    id: 'candle_cupcake_tower',
    name: 'Party Cupcake Tower',
    tagline: 'Chocolate-dipped cupcakes baked for the big countdown!',
    category: 'Sweet Treats',
    cuisineTag: 'Birthday Celebration',
    difficulty: 2,
    steps: ['Mix butter, flour, and sugar.', 'Swirl fudge and sprinkles.', 'Crown with fresh berry stars!'],
    requiredIngredients: ['flour', 'butter', 'chocolate_syrup', 'sprinkles'],
    bonusIngredient: 'honey',
    decoyTrap: 'garlic',
    seasonalEventId: 'birthday_celebration',
  },
];

export const ALL_RECIPES: Recipe[] = [...RECIPES, ...SEASONAL_RECIPES];
export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(
  ALL_RECIPES.map((r) => [r.id, r])
);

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

  // CHALLENGE / TUTORIAL / SEASONAL UNLOCKABLES (Strictly Cosmetic!)
  {
    id: 'star_toque',
    name: 'Starlight Toque',
    category: 'hat',
    rarity: 'epic',
    description: 'Golden star-crested chef hat for dedicated streak & challenge masters.',
    previewHex: '#FFF3B0',
    unlock: {
      type: 'milestone',
      requirementLabel: 'Reach a 7-Day Streak or claim a milestone reward',
    },
  },
  {
    id: 'beginner_apron',
    name: 'Kitchen Buddy Apron',
    category: 'apron',
    rarity: 'rare',
    description: 'Sunny mint training apron awarded for graduating from Kitchen Buddy Tutorial!',
    previewHex: '#CFF5E7',
    unlock: {
      type: 'milestone',
      requirementLabel: 'Complete the Interactive Kitchen Tutorial',
    },
  },
  {
    id: 'pumpkin_hat',
    name: 'Pumpkin Beanie',
    category: 'hat',
    rarity: 'epic',
    description: 'Limited Halloween Kitchen cozy pumpkin cap — zero spooks, pure flavor!',
    previewHex: '#FED7AA',
    unlock: { type: 'coins', cost: 140 },
  },
  {
    id: 'festive_scarf',
    name: 'Snowflake Scarf',
    category: 'accessory',
    rarity: 'epic',
    description: 'Limited Winter Festival knit scarf sprinkled with icy stars.',
    previewHex: '#DBEAFE',
    unlock: { type: 'coins', cost: 130 },
  },
  {
    id: 'heart_shades',
    name: 'Heart Shades',
    category: 'accessory',
    rarity: 'epic',
    description: "Limited Valentine's Kitchen rosy heart-framed glasses.",
    previewHex: '#FFD6E0',
    unlock: { type: 'coins', cost: 135 },
  },
  {
    id: 'sun_visor',
    name: 'Beach Sun Visor',
    category: 'hat',
    rarity: 'rare',
    description: 'Limited Summer Party tropical pastel sun visor.',
    previewHex: '#FEF08A',
    unlock: { type: 'coins', cost: 115 },
  },
  {
    id: 'party_cone_hat',
    name: 'Party Confetti Cap',
    category: 'hat',
    rarity: 'epic',
    description: 'Limited Birthday Celebration cone hat with confetti stripes!',
    previewHex: '#EAE0FF',
    unlock: { type: 'coins', cost: 145 },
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
  { id: 'kitchen_buddy', label: 'Buddy High-5', bubbleText: '🥄 Yes, Chef!', accentHex: '#159A73', bgHex: '#CFF5E7' },
  { id: 'boo_ghost', label: 'Spooky Boo', bubbleText: '👻 Boo-licious!', accentHex: '#EA580C', bgHex: '#FFEDD5' },
  { id: 'snow_sparkles', label: 'Frosty Cheer', bubbleText: '❄️ Stay Cozy!', accentHex: '#0284C7', bgHex: '#E0F2FE' },
  { id: 'love_letter', label: 'Sweet Note', bubbleText: '💌 Baked w/ Love!', accentHex: '#E11D48', bgHex: '#FFE4E6' },
  { id: 'beach_vibes', label: 'Sunny Flip', bubbleText: '🌴 Chill Prep!', accentHex: '#D97706', bgHex: '#FEF3C7' },
  { id: 'party_popper', label: 'Confetti Pop', bubbleText: '🎉 Happy Bake!', accentHex: '#7C4DFF', bgHex: '#EAE0FF' },
];

export const CHEF_EMOTE_MAP: Record<ChefEmoteId, ChefEmoteMeta> = Object.fromEntries(
  CHEF_EMOTES.map((e) => [e.id, e])
) as Record<ChefEmoteId, ChefEmoteMeta>;

export const LOBBY_COUNTDOWN_SECONDS = 4;
export const LOBBY_CHAT_COOLDOWN_MS = 1200;
export const LOBBY_CHAT_BUBBLE_MS = 3400;

export const LOBBY_CHAT_PRESETS: LobbyChatPreset[] = [
  { id: 'lets_cook', text: "Let's cook!", emoji: '🍳', accentHex: '#D97706', bgHex: '#FFF3B0' },
  { id: 'im_hungry', text: "I'm hungry!", emoji: '😋', accentHex: '#FF4D7D', bgHex: '#FFD6E0' },
  { id: 'ready_chef', text: 'Ready, chef!', emoji: '🫡', accentHex: '#159A73', bgHex: '#CFF5E7' },
  { id: 'my_kitchen', text: 'This kitchen is mine!', emoji: '👑', accentHex: '#7C4DFF', bgHex: '#EAE0FF' },
  { id: 'dont_burn', text: "Please don't burn the food!", emoji: '🔥', accentHex: '#EA580C', bgHex: '#FFE5D4' },
  { id: 'where_pizza', text: 'Where is my pizza?', emoji: '🍕', accentHex: '#0284C7', bgHex: '#E0F2FE' },
];

export const LOBBY_CHAT_PRESET_MAP: Record<string, LobbyChatPreset> = Object.fromEntries(
  LOBBY_CHAT_PRESETS.map((p) => [p.id, p])
);

// =========================================================================
// SPECTATORS
// =========================================================================
export const MAX_SPECTATORS_PER_ROOM = 8;
export const SPECTATOR_REACTION_COOLDOWN_MS = 1200;
export const SPECTATOR_REACTION_DISPLAY_MS = 3200;

export const SPECTATOR_REACTIONS: SpectatorReactionMeta[] = [
  { id: 'lets_go', text: "Let's go!", emoji: '🔥', accentHex: '#EA580C', bgHex: '#FFE5D4' },
  { id: 'amazing', text: 'Amazing!', emoji: '🌟', accentHex: '#D97706', bgHex: '#FFF3B0' },
  { id: 'oh_no', text: 'Oh no!', emoji: '😱', accentHex: '#DC2626', bgHex: '#FFE4E6' },
  { id: 'that_was_close', text: 'That was close!', emoji: '😅', accentHex: '#0284C7', bgHex: '#E0F2FE' },
  { id: 'chef_of_the_day', text: 'Chef of the day!', emoji: '👑', accentHex: '#7C4DFF', bgHex: '#EAE0FF' },
];

export const SPECTATOR_REACTION_MAP: Record<SpectatorReactionId, SpectatorReactionMeta> =
  Object.fromEntries(SPECTATOR_REACTIONS.map((r) => [r.id, r])) as Record<
    SpectatorReactionId,
    SpectatorReactionMeta
  >;

// =========================================================================
// DAILY CHALLENGES, WEEKLY CHALLENGES, ACHIEVEMENTS & STREAKS
// =========================================================================
export const DAILY_CHALLENGE_POOL: MissionDefinition[] = [
  {
    id: 'daily_matches_2',
    scope: 'daily',
    title: 'Double Shift',
    description: 'Complete 2 full cooking matches today.',
    metric: 'matches_completed',
    target: 2,
    rewardCoins: 45,
    iconName: 'Flame',
  },
  {
    id: 'daily_recipes_5',
    scope: 'daily',
    title: 'Five-Star Prep',
    description: 'Serve 5 exact recipes accurately across your shifts.',
    metric: 'recipes_completed',
    target: 5,
    rewardCoins: 50,
    iconName: 'Utensils',
  },
  {
    id: 'daily_disasters_3',
    scope: 'daily',
    title: 'Calm Under Pressure',
    description: 'Survive 3 kitchen disasters without panicking.',
    metric: 'disasters_survived',
    target: 3,
    rewardCoins: 40,
    iconName: 'ShieldCheck',
  },
  {
    id: 'daily_no_miss',
    scope: 'daily',
    title: 'Spotless Apron',
    description: 'Complete a match without tossing a wrong ingredient or decoy.',
    metric: 'no_miss_match',
    target: 1,
    rewardCoins: 60,
    iconName: 'Sparkles',
  },
  {
    id: 'daily_fast_chef',
    scope: 'daily',
    title: 'Turbo Service',
    description: 'Ring the service bell with 15+ seconds remaining.',
    metric: 'fast_recipe_under_15s',
    target: 1,
    rewardCoins: 40,
    iconName: 'Zap',
  },
  {
    id: 'daily_bonus_garnish',
    scope: 'daily',
    title: 'Secret Garnish',
    description: 'Include the recipe bonus ingredient 3 times.',
    metric: 'bonus_ingredients_total',
    target: 3,
    rewardCoins: 45,
    iconName: 'Star',
  },
];

export const WEEKLY_CHALLENGES: MissionDefinition[] = [
  {
    id: 'weekly_matches_10',
    scope: 'weekly',
    title: 'Bistro Regular',
    description: 'Complete 10 full cooking matches this week.',
    metric: 'matches_completed',
    target: 10,
    rewardCoins: 140,
    iconName: 'Calendar',
  },
  {
    id: 'weekly_recipes_25',
    scope: 'weekly',
    title: 'Line Cook Marathon',
    description: 'Successfully complete 25 exact recipes this week.',
    metric: 'recipes_completed',
    target: 25,
    rewardCoins: 160,
    iconName: 'Utensils',
  },
  {
    id: 'weekly_disasters_15',
    scope: 'weekly',
    title: 'Disaster Whisperer',
    description: 'Survive 15 synchronized kitchen disasters this week.',
    metric: 'disasters_survived',
    target: 15,
    rewardCoins: 150,
    iconName: 'Flame',
  },
  {
    id: 'weekly_wins_3',
    scope: 'weekly',
    title: 'Head Chef Trophy',
    description: 'Win 1st place in 3 multiplayer matches this week.',
    metric: 'matches_won',
    target: 3,
    rewardCoins: 180,
    rewardCosmeticId: 'star_toque',
    iconName: 'Trophy',
  },
  {
    id: 'weekly_perfect_5',
    scope: 'weekly',
    title: 'Michelin Garnisher',
    description: 'Include bonus garnishes in 8 recipes this week.',
    metric: 'bonus_ingredients_total',
    target: 8,
    rewardCoins: 130,
    iconName: 'Award',
  },
];

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_match',
    title: 'First Kitchen Shift',
    description: 'Finish your very first 3-player Kitchen Panic match.',
    requirementLabel: 'Complete 1 full match',
    category: 'progress',
    iconName: 'Sparkles',
    accentHex: '#159A73',
    bgHex: '#CFF5E7',
    rewardCoins: 25,
    rewardCosmeticId: 'silly',
  },
  {
    id: 'tutorial_graduate',
    title: 'Kitchen Buddy Graduate',
    description: 'Master cooking basics inside the interactive Kitchen Buddy tutorial.',
    requirementLabel: 'Complete all tutorial steps',
    category: 'progress',
    iconName: 'GraduationCap',
    accentHex: '#159A73',
    bgHex: '#CFF5E7',
    rewardCoins: 35,
    rewardCosmeticId: 'beginner_apron',
  },
  {
    id: 'disaster_tamer',
    title: 'Chaos Tamer',
    description: 'Tame 3 disasters inside a single chaotic match.',
    requirementLabel: 'Survive 3 disasters in 1 match',
    category: 'chaos',
    iconName: 'Flame',
    accentHex: '#EA580C',
    bgHex: '#FFE5D4',
    rewardCoins: 40,
    rewardCosmeticId: 'flower_crown',
  },
  {
    id: 'award_winner',
    title: 'Ribbon Collector',
    description: 'Take home at least one playful end-of-match chef award.',
    requirementLabel: 'Earn any match award',
    category: 'multiplayer',
    iconName: 'Award',
    accentHex: '#7C4DFF',
    bgHex: '#EAE0FF',
    rewardCoins: 35,
    rewardCosmeticId: 'rainbow_apron',
  },
  {
    id: 'supreme_champion',
    title: 'Supreme Head Chef',
    description: 'Outcook both rivals and claim #1 on the podium!',
    requirementLabel: 'Win 1st place in a match',
    category: 'multiplayer',
    iconName: 'Crown',
    accentHex: '#D97706',
    bgHex: '#FFF3B0',
    rewardCoins: 60,
    rewardCosmeticId: 'bear_hood',
  },
  {
    id: 'perfection_chef',
    title: 'Michelin Star Prep',
    description: 'Cook 15 exact recipes across your career without missing.',
    requirementLabel: 'Serve 15 exact recipes',
    category: 'cooking',
    iconName: 'Utensils',
    accentHex: '#FF4D7D',
    bgHex: '#FFD6E0',
    rewardCoins: 55,
  },
  {
    id: 'speed_chef',
    title: 'Lightning Whisk',
    description: 'Submit 5 dishes with 15+ seconds left on the round clock.',
    requirementLabel: '5 fast submits (>=15s left)',
    category: 'cooking',
    iconName: 'Zap',
    accentHex: '#0284C7',
    bgHex: '#E0F2FE',
    rewardCoins: 45,
  },
  {
    id: 'party_host',
    title: 'Friendly Bistro Host',
    description: 'Cook alongside 4 different fellow chefs in multiplayer rooms.',
    requirementLabel: 'Play with 4 unique teammates',
    category: 'multiplayer',
    iconName: 'Users',
    accentHex: '#7C4DFF',
    bgHex: '#EAE0FF',
    rewardCoins: 50,
  },
  {
    id: 'chaos_survivor_25',
    title: 'Unstoppable Sous Chef',
    description: 'Outsmart 25 kitchen disasters across your cooking career.',
    requirementLabel: 'Survive 25 disasters total',
    category: 'chaos',
    iconName: 'ShieldCheck',
    accentHex: '#E11D48',
    bgHex: '#FFE4E6',
    rewardCoins: 75,
  },
  {
    id: 'seasonal_celebrator',
    title: 'Festival Chef',
    description: 'Serve 3 festive dishes during any limited-time seasonal event.',
    requirementLabel: 'Serve 3 seasonal event recipes',
    category: 'progress',
    iconName: 'PartyPopper',
    accentHex: '#D97706',
    bgHex: '#FEF3C7',
    rewardCoins: 50,
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDefinition> = Object.fromEntries(
  ACHIEVEMENT_DEFINITIONS.map((a) => [a.id, a])
);

export const STREAK_MILESTONES: StreakMilestoneDefinition[] = [
  { days: 3, title: '3-Day Kitchen Spark', rewardCoins: 45 },
  { days: 7, title: '7-Day Master Chef Streak', rewardCoins: 100, rewardCosmeticId: 'star_toque' },
  { days: 14, title: '14-Day Bistro Legend', rewardCoins: 200 },
];

// =========================================================================
// PLAYER LEVELS (Zero Gameplay Advantage)
// =========================================================================
export const CHEF_LEVEL_TIERS: ChefLevelMeta[] = [
  { level: 1, title: 'Beginner Chef', minXp: 0, accentHex: '#64748B', badgeBgHex: '#F1F5F9' },
  { level: 2, title: 'Junior Chef', minXp: 150, accentHex: '#159A73', badgeBgHex: '#CFF5E7' },
  { level: 3, title: 'Skilled Cook', minXp: 400, accentHex: '#0284C7', badgeBgHex: '#E0F2FE' },
  { level: 4, title: 'Kitchen Expert', minXp: 800, accentHex: '#7C4DFF', badgeBgHex: '#EAE0FF' },
  { level: 5, title: 'Master Chef', minXp: 1400, accentHex: '#D97706', badgeBgHex: '#FFF3B0' },
  { level: 6, title: 'Legendary Chef', minXp: 2300, accentHex: '#FF4D7D', badgeBgHex: '#FFD6E0' },
];

export function computeChefLevelFromXp(xp: number): {
  level: number;
  title: ChefLevelMeta['title'];
  nextLevelXp: number | null;
  meta: ChefLevelMeta;
} {
  let current = CHEF_LEVEL_TIERS[0];
  let next: ChefLevelMeta | null = CHEF_LEVEL_TIERS[1] ?? null;
  for (let i = 0; i < CHEF_LEVEL_TIERS.length; i++) {
    if (xp >= CHEF_LEVEL_TIERS[i].minXp) {
      current = CHEF_LEVEL_TIERS[i];
      next = CHEF_LEVEL_TIERS[i + 1] ?? null;
    }
  }
  return {
    level: current.level,
    title: current.title,
    nextLevelXp: next ? next.minXp : null,
    meta: current,
  };
}

// =========================================================================
// SEASONAL EVENTS & SPECIAL GAME MODES
// =========================================================================
export const SEASONAL_EVENTS: SeasonalEventMeta[] = [
  {
    id: 'winter_festival',
    name: 'Winter Festival Kitchen',
    subtitle: 'Cozy cocoa, gingerbread spice & frosted chef fashion!',
    badgeEmoji: '❄️',
    accentHex: '#0284C7',
    bgHex: '#E0F2FE',
    bannerBgHex: '#BAE6FD',
    patternClass: 'bg-seasonal-winter',
    recipeIds: ['cozy_hot_chocolate', 'gingerbread_cookies', 'snowman_pancakes'],
    cosmeticIds: ['festive_scarf'],
    emoteId: 'snow_sparkles',
    achievementId: 'seasonal_celebrator',
    startMonthDay: '12-01',
    endMonthDay: '01-15',
    decorTagline: 'Frosty Bistro Lights & Cinnamon Steam!',
  },
  {
    id: 'valentines_kitchen',
    name: "Valentine's Kitchen",
    subtitle: 'Bake sweet heart cookies, pink smoothies & berry parfaits!',
    badgeEmoji: '💝',
    accentHex: '#E11D48',
    bgHex: '#FFE4E6',
    bannerBgHex: '#FFD6E0',
    patternClass: 'bg-seasonal-valentine',
    recipeIds: ['heart_cookies', 'strawberry_love_parfait', 'pink_love_smoothie'],
    cosmeticIds: ['heart_shades'],
    emoteId: 'love_letter',
    achievementId: 'seasonal_celebrator',
    startMonthDay: '02-01',
    endMonthDay: '02-20',
    decorTagline: 'Candy Hearts & Rosewater Whisking!',
  },
  {
    id: 'summer_party',
    name: 'Summer Beach Kitchen',
    subtitle: 'Chill mango smoothies, fruity popsicles & boardwalk sundaes!',
    badgeEmoji: '🌴',
    accentHex: '#D97706',
    bgHex: '#FEF3C7',
    bannerBgHex: '#FDE68A',
    patternClass: 'bg-seasonal-summer',
    recipeIds: ['sunny_mango_smoothie', 'fruit_popsicles', 'boardwalk_sundae'],
    cosmeticIds: ['sun_visor'],
    emoteId: 'beach_vibes',
    achievementId: 'seasonal_celebrator',
    startMonthDay: '06-15',
    endMonthDay: '08-31',
    decorTagline: 'Sunny Boardwalk Umbrellas & Mango Breeze!',
  },
  {
    id: 'halloween_kitchen',
    name: 'Halloween Spook Kitchen',
    subtitle: 'Friendly ghost cookies, spooky soup & giggling cauldron chaos!',
    badgeEmoji: '🎃',
    accentHex: '#EA580C',
    bgHex: '#FFEDD5',
    bannerBgHex: '#FED7AA',
    patternClass: 'bg-seasonal-halloween',
    recipeIds: ['pumpkin_spook_soup', 'monster_cupcakes', 'ghost_cookies'],
    cosmeticIds: ['pumpkin_hat'],
    emoteId: 'boo_ghost',
    achievementId: 'seasonal_celebrator',
    startMonthDay: '10-15',
    endMonthDay: '11-05',
    decorTagline: 'Lantern Glow & Friendly Ghost Steam!',
  },
  {
    id: 'birthday_celebration',
    name: 'Birthday Cake Bash',
    subtitle: 'Confetti cakes, party milkshakes & sparkling kitchen balloons!',
    badgeEmoji: '🎂',
    accentHex: '#7C4DFF',
    bgHex: '#EAE0FF',
    bannerBgHex: '#DDD6FE',
    patternClass: 'bg-seasonal-birthday',
    recipeIds: ['confetti_birthday_cake', 'party_berry_shake', 'candle_cupcake_tower'],
    cosmeticIds: ['party_cone_hat'],
    emoteId: 'party_popper',
    achievementId: 'seasonal_celebrator',
    startMonthDay: '05-01',
    endMonthDay: '05-20',
    decorTagline: 'Confetti Banners & Birthday Whisking!',
  },
];

export const SEASONAL_EVENT_MAP: Record<SeasonalEventId, SeasonalEventMeta> = Object.fromEntries(
  SEASONAL_EVENTS.map((e) => [e.id, e])
) as Record<SeasonalEventId, SeasonalEventMeta>;

export function resolveActiveSeasonalEvent(now: number = Date.now()): {
  activeEvent: SeasonalEventMeta | null;
  activeEndsAt: number | null;
  upcomingEvents: Array<{ event: SeasonalEventMeta; startsAt: number; endsAt: number }>;
} {
  const d = new Date(now);
  const year = d.getUTCFullYear();

  const buildWindow = (ev: SeasonalEventMeta, baseYear: number) => {
    const [sm, sd] = ev.startMonthDay.split('-').map(Number);
    const [em, ed] = ev.endMonthDay.split('-').map(Number);
    const startYear = em < sm && d.getUTCMonth() + 1 <= em ? baseYear - 1 : baseYear;
    const endYear = em < sm ? startYear + 1 : startYear;
    const startsAt = Date.UTC(startYear, sm - 1, sd, 0, 0, 0, 0);
    const endsAt = Date.UTC(endYear, em - 1, ed, 23, 59, 59, 999);
    return { event: ev, startsAt, endsAt };
  };

  let activeEvent: SeasonalEventMeta | null = null;
  let activeEndsAt: number | null = null;
  const upcomingEvents: Array<{ event: SeasonalEventMeta; startsAt: number; endsAt: number }> = [];

  for (const ev of SEASONAL_EVENTS) {
    let win = buildWindow(ev, year);
    if (now >= win.startsAt && now <= win.endsAt) {
      activeEvent = ev;
      activeEndsAt = win.endsAt;
    } else {
      if (win.endsAt < now) {
        win = buildWindow(ev, year + 1);
      }
      upcomingEvents.push(win);
    }
  }

  upcomingEvents.sort((a, b) => a.startsAt - b.startsAt);
  return { activeEvent, activeEndsAt, upcomingEvents };
}

export const SPECIAL_GAME_MODES: SpecialGameModeMeta[] = [
  {
    id: 'standard',
    name: 'Classic Panic',
    shortDesc: 'Balanced 30s rounds, 5 recipes, and signature kitchen disasters.',
    badgeEmoji: '🍳',
    accentHex: '#FF4D7D',
    bgHex: '#FFD6E0',
    cookingSeconds: 30,
    disasterFrequencyMultiplier: 1,
    teamScoring: false,
    mysteryRecipe: false,
  },
  {
    id: 'rush_hour',
    name: 'Rush Hour',
    shortDesc: 'Snappy 15s turbo rounds — speed is everything!',
    badgeEmoji: '⚡',
    accentHex: '#EA580C',
    bgHex: '#FFE5D4',
    cookingSeconds: 15,
    disasterFrequencyMultiplier: 1.25,
    teamScoring: false,
    mysteryRecipe: false,
  },
  {
    id: 'teamwork',
    name: 'Teamwork Mode',
    shortDesc: 'All 3 chefs combine forces for a shared Team Kitchen Score!',
    badgeEmoji: '🤝',
    accentHex: '#159A73',
    bgHex: '#CFF5E7',
    cookingSeconds: 30,
    disasterFrequencyMultiplier: 1,
    teamScoring: true,
    mysteryRecipe: false,
  },
  {
    id: 'chaos',
    name: 'Chaos Mode',
    shortDesc: 'Double kitchen chaos events & high-energy frantic prep!',
    badgeEmoji: '🔥',
    accentHex: '#E11D48',
    bgHex: '#FFE4E6',
    cookingSeconds: 30,
    disasterFrequencyMultiplier: 2,
    teamScoring: false,
    mysteryRecipe: false,
  },
  {
    id: 'mystery_recipe',
    name: 'Mystery Recipe',
    shortDesc: 'Half the recipe card is hidden in flour dust — deduce the dish!',
    badgeEmoji: '🔮',
    accentHex: '#7C4DFF',
    bgHex: '#EAE0FF',
    cookingSeconds: 45,
    disasterFrequencyMultiplier: 1,
    teamScoring: false,
    mysteryRecipe: true,
  },
  {
    id: 'relaxed',
    name: 'Relaxed Kitchen',
    shortDesc: 'Calm 45s timers & gentle chaos — great for cozy experimenting.',
    badgeEmoji: '🍵',
    accentHex: '#0284C7',
    bgHex: '#E0F2FE',
    cookingSeconds: 45,
    disasterFrequencyMultiplier: 0.4,
    teamScoring: false,
    mysteryRecipe: false,
  },
];

export const SPECIAL_GAME_MODE_MAP: Record<SpecialGameModeId, SpecialGameModeMeta> =
  Object.fromEntries(SPECIAL_GAME_MODES.map((m) => [m.id, m])) as Record<
    SpecialGameModeId,
    SpecialGameModeMeta
  >;

export const DEFAULT_ROOM_CONFIG: RoomGameConfig = {
  mode: 'standard',
  rounds: 5,
  cookingSeconds: 30,
  difficulty: 'normal',
  chaosLevel: 'normal',
  recipeFilter: 'all',
  selectedRecipeIds: [],
  speedBonusEnabled: true,
  perfectBonusEnabled: true,
  mistakePenaltyEnabled: true,
  teamScoring: false,
  mysteryIngredients: false,
  isCustom: false,
  isRanked: true,
};

export const BUILTIN_CUSTOM_CHALLENGE_PRESETS: Array<{
  id: string;
  title: string;
  description: string;
  badgeEmoji: string;
  config: RoomGameConfig;
}> = [
  {
    id: 'preset_no_mistakes',
    title: 'Perfectionists Only',
    description: 'Hard difficulty with zero tolerance for wrong ingredients!',
    badgeEmoji: '✨',
    config: {
      ...DEFAULT_ROOM_CONFIG,
      mode: 'standard',
      rounds: 5,
      cookingSeconds: 30,
      difficulty: 'hard',
      chaosLevel: 'normal',
      mistakePenaltyEnabled: true,
      isCustom: true,
      isRanked: false,
      presetName: 'Perfectionists Only',
    },
  },
  {
    id: 'preset_extreme_speed',
    title: 'Extreme Speed Cooking',
    description: '15-second turbo sprints across 7 hectic rounds!',
    badgeEmoji: '⚡',
    config: {
      ...DEFAULT_ROOM_CONFIG,
      mode: 'rush_hour',
      rounds: 7,
      cookingSeconds: 15,
      difficulty: 'extreme',
      chaosLevel: 'maximum',
      isCustom: true,
      isRanked: false,
      presetName: 'Extreme Speed Cooking',
    },
  },
  {
    id: 'preset_dessert_duel',
    title: 'Sweet Tooth Bake-Off',
    description: 'All desserts menu with peaceful no-chaos frosting fun.',
    badgeEmoji: '🍰',
    config: {
      ...DEFAULT_ROOM_CONFIG,
      mode: 'relaxed',
      rounds: 5,
      cookingSeconds: 45,
      difficulty: 'normal',
      chaosLevel: 'off',
      recipeFilter: 'desserts',
      isCustom: true,
      isRanked: false,
      presetName: 'Sweet Tooth Bake-Off',
    },
  },
  {
    id: 'preset_mystery_madness',
    title: 'Mystery Spice Madness',
    description: 'Hidden recipe clues + maximum chaotic disasters!',
    badgeEmoji: '🔮',
    config: {
      ...DEFAULT_ROOM_CONFIG,
      mode: 'mystery_recipe',
      rounds: 5,
      cookingSeconds: 45,
      difficulty: 'hard',
      chaosLevel: 'maximum',
      mysteryIngredients: true,
      isCustom: true,
      isRanked: false,
      presetName: 'Mystery Spice Madness',
    },
  },
];
