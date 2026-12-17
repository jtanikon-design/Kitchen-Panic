import React, { useMemo } from 'react';
import { Lightbulb } from 'lucide-react';
import { INGREDIENT_MAP } from '../../shared/catalog.ts';
import type { KitchenDisaster, PublicPlayer, Recipe } from '../../shared/types.ts';

interface KitchenBuddyToastProps {
  enabled: boolean;
  recipe: Recipe | null;
  me: PublicPlayer | null;
  activeDisaster: KitchenDisaster | null;
  disasterEnded: boolean;
  secondsLeft: number;
}

export const KitchenBuddyToast: React.FC<KitchenBuddyToastProps> = ({
  enabled,
  recipe,
  me,
  activeDisaster,
  disasterEnded,
  secondsLeft,
}) => {
  const hintText = useMemo(() => {
    if (!enabled || !me || !recipe || me.submitted) return null;

    if (activeDisaster && !disasterEnded && !me.disasterCleared) {
      return `Disaster alert: ${activeDisaster.effectHint}`;
    }
    if (me.bowl.includes(recipe.decoyTrap)) {
      const decoyName = INGREDIENT_MAP[recipe.decoyTrap]?.name ?? recipe.decoyTrap;
      return `Watch out! ${decoyName} is a decoy trap—tap it in your bowl to remove it!`;
    }
    const missingReq = recipe.requiredIngredients.find((id) => !me.bowl.includes(id));
    if (missingReq) {
      const ingName = INGREDIENT_MAP[missingReq]?.name ?? missingReq;
      return `Next ingredient needed: ${ingName}`;
    }
    if (!me.bowl.includes(recipe.bonusIngredient)) {
      const bonusName = INGREDIENT_MAP[recipe.bonusIngredient]?.name ?? recipe.bonusIngredient;
      return `All required items packed! Grab bonus garnish ${bonusName} or hit Serve Dish!`;
    }
    if (secondsLeft <= 6) {
      return 'Timer is low—hit Serve Dish right now to score!';
    }
    return 'Plate looks spotless! Hit Serve Dish for a speed bonus!';
  }, [enabled, me, recipe, activeDisaster, disasterEnded, secondsLeft]);

  if (!hintText) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl bg-[#FFF3B0]/90 border-2 border-[#3B2322] px-3.5 py-2 flex items-center gap-2 text-xs font-extrabold text-[#3B2322]"
    >
      <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0" />
      <span>
        <strong>Kitchen Buddy:</strong> {hintText}
      </span>
    </div>
  );
};
