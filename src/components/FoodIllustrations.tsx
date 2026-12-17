import React from 'react';
import type { DisasterId } from '../../shared/types.ts';

export const IngredientIllustration: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'w-9 h-9',
}) => {
  switch (id) {
    case 'pizza_dough':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="11" fill="#FEF3C7" />
          <circle cx="19" cy="20" r="1.5" fill="#D97706" opacity="0.4" />
          <circle cx="28" cy="27" r="1.5" fill="#D97706" opacity="0.4" />
        </svg>
      );
    case 'burger_bun':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 26c0-9 6-14 15-14s15 5 15 14H9z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" />
          <rect x="9" y="29" width="30" height="7" rx="3.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" />
          <ellipse cx="18" cy="18" rx="1.4" ry="0.9" fill="#FFFBEB" />
          <ellipse cx="24" cy="16" rx="1.4" ry="0.9" fill="#FFFBEB" />
          <ellipse cx="30" cy="19" rx="1.4" ry="0.9" fill="#FFFBEB" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 20c0-6 5-9 12-9s12 3 12 9c2 1 2 4 0 5v12a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V25c-2-1-2-4 0-5z" fill="#D97706" />
          <path d="M15 21c0-4 4-7 9-7s9 3 9 7v15H15V21z" fill="#FDE68A" />
        </svg>
      );
    case 'flour':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 15h18l2 23H13l2-23z" fill="#FFF7ED" stroke="#C29B7B" strokeWidth="2" />
          <path d="M17 15l-2-5h18l-2 5" fill="#F3E5D8" stroke="#C29B7B" strokeWidth="2" />
          <circle cx="24" cy="27" r="4.5" fill="#E6CCB2" />
        </svg>
      );
    case 'pasta':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 24c4-11 22-11 26 0" fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <path d="M13 30c4-10 18-10 22 0" fill="none" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
          <path d="M16 35c3-7 13-7 16 0" fill="none" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'rice':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 24c0-7 5-11 12-11s12 4 12 11H12z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M10 24h28c-1 9-6 14-14 14s-13-5-14-14z" fill="#6366F1" />
          <circle cx="20" cy="19" r="1.3" fill="#CBD5E1" />
          <circle cx="26" cy="17" r="1.3" fill="#CBD5E1" />
          <circle cx="28" cy="21" r="1.3" fill="#CBD5E1" />
        </svg>
      );
    case 'noodles':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 25h28c-1 9-6 14-14 14s-13-5-14-14z" fill="#FF758F" />
          <path d="M14 25c0-6 5-10 10-10s10 4 10 10" fill="none" stroke="#FBBF24" strokeWidth="3" />
          <path d="M17 25c0-4 3-7 7-7s7 3 7 7" fill="none" stroke="#FDE047" strokeWidth="2.5" />
          <path d="M26 11l12-3M27 15l12-1" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'dosa_batter':
    case 'idli_batter':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 21h28v4c0 8-5 13-14 13s-14-5-14-13v-4z" fill={id === 'dosa_batter' ? '#64748B' : '#0EA5E9'} />
          <ellipse cx="24" cy="21" rx="14" ry="5" fill="#FFFDF9" stroke="#CBD5E1" strokeWidth="1.8" />
          <circle cx="21" cy="21" r="1.5" fill="#E2E8F0" />
          <circle cx="27" cy="20" r="1.2" fill="#E2E8F0" />
        </svg>
      );
    case 'pav_buns':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="9" y="17" width="15" height="16" rx="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          <rect x="24" y="17" width="15" height="16" rx="5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.5" />
          <path d="M12 21h9M27 21h9" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'flatbread':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#F6D59A" stroke="#C97F2E" strokeWidth="2" />
          <circle cx="19" cy="19" r="2" fill="#C97F2E" opacity="0.55" />
          <circle cx="29" cy="22" r="2.2" fill="#C97F2E" opacity="0.5" />
          <circle cx="22" cy="29" r="1.8" fill="#C97F2E" opacity="0.55" />
        </svg>
      );
    case 'waffle_batter':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="11" width="26" height="26" rx="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <path d="M17 14v20M24 14v20M31 14v20M14 17h20M14 24h20M14 31h20" stroke="#D97706" strokeWidth="2" />
        </svg>
      );
    case 'tomato':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="27" r="15" fill="#FF595E" />
          <circle cx="19" cy="22" r="4" fill="#FF8589" opacity="0.7" />
          <path d="M24 12c-3-4-8-3-9-1 4 1 6 3 7 4-3 0-6 2-7 4 4-1 7 0 9 1 2-1 5-2 9-1-1-2-4-4-7-4 1-1 3-3 7-4-1-2-6-3-9 1z" fill="#2A9D8F" />
        </svg>
      );
    case 'potato':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="22" cy="26" rx="13" ry="10" transform="rotate(-15 22 26)" fill="#D4A373" stroke="#9C6644" strokeWidth="2" />
          <ellipse cx="30" cy="20" rx="8" ry="6" transform="rotate(20 30 20)" fill="#E6CCB2" stroke="#9C6644" strokeWidth="1.8" />
          <circle cx="19" cy="25" r="1.2" fill="#7F5539" />
          <circle cx="25" cy="29" r="1.2" fill="#7F5539" />
        </svg>
      );
    case 'onion':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 10c2 5 11 9 11 19 0 7-5 11-11 11s-11-4-11-11c0-10 9-14 11-19z" fill="#C084FC" stroke="#7E22CE" strokeWidth="2" />
          <path d="M24 12v28M18 19c-2 6-2 13 1 19M30 19c2 6 2 13-1 19" stroke="#E9D5FF" strokeWidth="1.6" fill="none" />
        </svg>
      );
    case 'garlic':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 9c1 4 10 9 12 18 1 7-5 13-12 13s-13-6-12-13c2-9 11-14 12-18z" fill="#F8EDE3" stroke="#DFC9B8" strokeWidth="2" />
          <path d="M24 10v30M18 16c-2 7-2 16 1 22M30 16c2 7 2 16-1 22" stroke="#DEC5B0" strokeWidth="1.6" fill="none" />
        </svg>
      );
    case 'lettuce':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="14" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <path d="M15 24c3-5 8-6 10-1 3-5 9-4 10 2M17 31c4 3 10 3 14 0" stroke="#15803D" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'mixed_veggies':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 28l11-15 6 6-11 15-6-6z" fill="#FB923C" />
          <circle cx="31" cy="29" r="6" fill="#22C55E" />
          <circle cx="19" cy="31" r="5" fill="#FACC15" />
          <circle cx="26" cy="18" r="4" fill="#EF4444" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 21c0-6 5-9 11-9s11 3 11 9c0 10-7 19-11 19s-11-9-11-19z" fill="#FF4D7D" />
          <path d="M17 13c3-3 5-1 7 1 2-2 4-4 7-1-2 2-5 2-7 1-2 1-5 1-7-1z" fill="#2EC4B6" />
          <circle cx="20" cy="22" r="1.2" fill="#FFF3B0" />
          <circle cx="28" cy="22" r="1.2" fill="#FFF3B0" />
          <circle cx="24" cy="28" r="1.2" fill="#FFF3B0" />
        </svg>
      );
    case 'mango':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M26 11c7 0 12 6 10 15-2 9-9 13-16 12-7-1-9-7-6-14 3-7 6-13 12-13z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.8" />
          <path d="M28 11c2-3 5-4 8-3-1 3-4 4-8 3z" fill="#22C55E" />
          <ellipse cx="22" cy="22" rx="4" ry="2.2" transform="rotate(-30 22 22)" fill="#FDE047" opacity="0.7" />
        </svg>
      );
    case 'lemon':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="25" rx="15" ry="11" transform="rotate(-18 24 25)" fill="#FFE047" />
          <circle cx="10" cy="30" r="2.5" fill="#FFE047" />
          <circle cx="38" cy="20" r="2.5" fill="#FFE047" />
          <ellipse cx="22" cy="21" rx="6" ry="2.2" transform="rotate(-18 22 21)" fill="#FFF8B8" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 16c-5-3-12 0-12 10 0 8 5 13 9 13 2 0 3-1 3-1s1 1 3 1c4 0 9-5 9-13 0-10-7-13-12-10z" fill="#EF4444" />
          <path d="M24 16V10" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M25 11c3-3 6-2 7 0-2 2-5 2-7 0z" fill="#22C55E" />
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 31c8 6 22 1 25-16 1-2-2-3-3-1-3 10-12 15-20 12-2-1-4 3-2 5z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.8" />
        </svg>
      );
    case 'mint':
    case 'oregano':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 38V20" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 28c-9 0-14-6-13-13 7-1 13 4 13 13z" fill={id === 'mint' ? '#34D399' : '#4ADE80'} />
          <path d="M24 24c9 0 14-7 13-14-7-1-13 5-13 14z" fill={id === 'mint' ? '#10B981' : '#22C55E'} />
        </svg>
      );
    case 'mozzarella':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 34L38 16l2 18H8z" fill="#F59E0B" />
          <path d="M8 34L27 12l11 4L8 34z" fill="#FDE68A" />
          <circle cx="22" cy="29" r="2.6" fill="#D97706" />
          <circle cx="31" cy="27" r="2" fill="#D97706" />
        </svg>
      );
    case 'butter':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="29" width="32" height="7" rx="3" fill="#E2E8F0" />
          <rect x="13" y="16" width="22" height="14" rx="3" fill="#FFE169" stroke="#EAB308" strokeWidth="1.5" />
          <path d="M16 19h16" stroke="#FFFBEB" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'milk':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M17 16l4-7h6l4 7v22a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2V16z" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />
          <rect x="17" y="23" width="14" height="9" fill="#DBEAFE" />
          <rect x="20" y="7" width="8" height="3" rx="1" fill="#3B82F6" />
        </svg>
      );
    case 'eggs':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="19" cy="26" rx="8" ry="11" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
          <ellipse cx="29" cy="24" rx="8" ry="11" fill="#FFFDF9" stroke="#D97706" strokeWidth="1.8" />
        </svg>
      );
    case 'fresh_cream':
    case 'whipped_cream':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 33c0-4 5-6 13-6s13 2 13 6-4 5-13 5-13-1-13-5z" fill="#FFFDF9" stroke={id === 'fresh_cream' ? '#38BDF8' : '#F472B6'} strokeWidth="2" />
          <path d="M14 27c0-5 4-7 10-7s10 2 10 7" fill="#FFFDF9" stroke={id === 'fresh_cream' ? '#38BDF8' : '#F472B6'} strokeWidth="2" />
          <path d="M18 20c0-5 4-8 6-11 2 3 6 6 6 11" fill="#FFFDF9" stroke={id === 'fresh_cream' ? '#38BDF8' : '#F472B6'} strokeWidth="2" />
        </svg>
      );
    case 'yogurt':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 17h22l-3 21H16l-3-21z" fill="#F8FAFC" stroke="#818CF8" strokeWidth="2" />
          <rect x="11" y="13" width="26" height="5" rx="2.5" fill="#6366F1" />
          <circle cx="24" cy="28" r="4" fill="#C7D2FE" />
        </svg>
      );
    case 'paneer':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="12" y="15" width="14" height="14" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
          <rect x="22" y="21" width="14" height="14" rx="3" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      );
    case 'veggie_patty':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="26" rx="15" ry="9" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <ellipse cx="24" cy="23" rx="15" ry="8" fill="#B45309" />
          <circle cx="19" cy="22" r="1.5" fill="#22C55E" />
          <circle cx="28" cy="24" r="1.5" fill="#FB923C" />
        </svg>
      );
    case 'ice_cubes':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="17" width="15" height="15" rx="3" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <rect x="22" y="12" width="15" height="15" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
        </svg>
      );
    case 'tomato_sauce':
    case 'ketchup':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="17" y="16" width="14" height="23" rx="4" fill={id === 'ketchup' ? '#E11D48' : '#DC2626'} />
          <path d="M21 16l2-8h2l2 8" fill="#F87171" />
          <rect x="19" y="23" width="10" height="8" rx="1.5" fill="#FFFDF9" />
        </svg>
      );
    case 'salt':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 18h16l2 20H14l2-20z" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
          <path d="M18 18c0-4 3-6 6-6s6 2 6 6" fill="#94A3B8" />
          <circle cx="24" cy="28" r="3" fill="#CBD5E1" />
        </svg>
      );
    case 'cooking_oil':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="17" y="15" width="14" height="24" rx="4" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          <rect x="21" y="9" width="6" height="6" rx="1" fill="#D97706" />
        </svg>
      );
    case 'soy_sauce':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M18 15h12l2 23H16l2-23z" fill="#451A03" />
          <rect x="20" y="9" width="8" height="6" rx="1" fill="#DC2626" />
          <rect x="18" y="23" width="12" height="7" fill="#FEF3C7" />
        </svg>
      );
    case 'spices':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 23h26c-1 9-6 14-13 14s-12-5-13-14z" fill="#EA580C" stroke="#9A3412" strokeWidth="2" />
          <path d="M15 23c2-5 5-8 9-8s7 3 9 8" fill="#F59E0B" />
        </svg>
      );
    case 'chutney':
    case 'sambar':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 22h26v3c0 8-5 13-13 13s-13-5-13-13v-3z" fill="#64748B" />
          <ellipse cx="24" cy="22" rx="13" ry="4" fill={id === 'chutney' ? '#ECFDF5' : '#D97706'} />
          <circle cx="24" cy="22" r="2.2" fill={id === 'chutney' ? '#16A34A' : '#DC2626'} />
        </svg>
      );
    case 'sugar':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 33c2-9 7-15 13-15s11 6 13 15H11z" fill="#FFFFFF" stroke="#F472B6" strokeWidth="2" />
          <circle cx="20" cy="14" r="1.5" fill="#F472B6" />
          <circle cx="28" cy="13" r="1.5" fill="#FB7185" />
        </svg>
      );
    case 'chocolate':
    case 'choc_chips':
    case 'cocoa_powder':
    case 'coffee_powder':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="10" width="22" height="28" rx="3" fill="#5C3A21" />
          <rect x="16" y="13" width="7" height="6" rx="1" fill="#7B5030" />
          <rect x="25" y="13" width="7" height="6" rx="1" fill="#7B5030" />
          <path d="M12 27h24v11a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V27z" fill={id === 'coffee_powder' ? '#D97706' : '#FF4D7D'} />
        </svg>
      );
    case 'maple_syrup':
    case 'honey':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 20c0-4 4-7 9-7s9 3 9 7v12c0 4-4 7-9 7s-9-3-9-7V20z" fill={id === 'maple_syrup' ? '#B45309' : '#F59E0B'} />
          <rect x="18" y="9" width="12" height="5" rx="2" fill="#78350F" />
        </svg>
      );
    case 'vanilla_ice_cream':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M17 25h14l-7 15-7-15z" fill="#F59E0B" />
          <circle cx="24" cy="19" r="9" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
        </svg>
      );
    case 'chocolate_syrup':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="17" y="15" width="14" height="24" rx="4" fill="#451A03" />
          <path d="M21 15l2-7h2l2 7" fill="#78350F" />
          <rect x="19" y="23" width="10" height="8" rx="1.5" fill="#FDE68A" />
        </svg>
      );
    case 'sprinkles':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="16" width="8" height="3.5" rx="1.7" transform="rotate(-25 17 17)" fill="#FF4D7D" />
          <rect x="26" y="14" width="8" height="3.5" rx="1.7" transform="rotate(35 30 15)" fill="#3B82F6" />
          <rect x="19" y="25" width="9" height="3.5" rx="1.7" transform="rotate(15 23 26)" fill="#FBBF24" />
          <rect x="12" y="31" width="8" height="3.5" rx="1.7" transform="rotate(40 16 32)" fill="#10B981" />
          <rect x="28" y="29" width="8" height="3.5" rx="1.7" transform="rotate(-30 32 30)" fill="#8B5CF6" />
        </svg>
      );
  }
};

/**
 * Large, appetizing custom illustrations for all 24 finished dishes.
 */
export const DishIllustration: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'w-20 h-20',
}) => {
  switch (id) {
    case 'cheese_pizza':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#E69F45" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="21" fill="#EF4444" />
          <circle cx="32" cy="32" r="19" fill="#FDE047" />
          <path d="M32 6v52M6 32h52M14 14l36 36M50 14L14 50" stroke="#D97706" strokeWidth="1.3" opacity="0.55" />
          <circle cx="24" cy="22" r="2.2" fill="#15803D" />
          <circle cx="40" cy="25" r="2.2" fill="#15803D" />
          <circle cx="28" cy="40" r="2.2" fill="#15803D" />
          <circle cx="40" cy="39" r="2" fill="#15803D" />
        </svg>
      );
    case 'veggie_burger':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 29c0-11 9-17 20-17s20 6 20 17H12z" fill="#F59E0B" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="25" cy="20" rx="2" ry="1.2" fill="#FFFBEB" />
          <ellipse cx="34" cy="18" rx="2" ry="1.2" fill="#FFFBEB" />
          <ellipse cx="41" cy="22" rx="2" ry="1.2" fill="#FFFBEB" />
          <path d="M10 31c4-3 8 3 12 0s8 3 12 0 8 3 12 0 6 2 8 0v4H10v-4z" fill="#4ADE80" stroke="#3B2322" strokeWidth="2" />
          <rect x="11" y="35" width="42" height="5" rx="2" fill="#FDE047" stroke="#3B2322" strokeWidth="2" />
          <rect x="12" y="40" width="40" height="7" rx="3.5" fill="#92400E" stroke="#3B2322" strokeWidth="2" />
          <rect x="12" y="47" width="40" height="7" rx="3.5" fill="#F59E0B" stroke="#3B2322" strokeWidth="2.5" />
        </svg>
      );
    case 'grilled_sandwich':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="16" width="40" height="32" rx="6" fill="#F59E0B" stroke="#3B2322" strokeWidth="2.5" />
          <rect x="16" y="20" width="32" height="24" rx="4" fill="#FDE68A" />
          <path d="M16 44l32-24" stroke="#B45309" strokeWidth="2.5" />
          <path d="M26 36l12-4 3 6-15 2z" fill="#FACC15" />
          <circle cx="24" cy="28" r="4" fill="#EF4444" />
        </svg>
      );
    case 'french_fries':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="18" y="12" width="6" height="24" rx="2" transform="rotate(-10 21 24)" fill="#FACC15" stroke="#3B2322" strokeWidth="2" />
          <rect x="26" y="9" width="6" height="26" rx="2" fill="#FDE047" stroke="#3B2322" strokeWidth="2" />
          <rect x="34" y="11" width="6" height="25" rx="2" transform="rotate(8 37 23)" fill="#FACC15" stroke="#3B2322" strokeWidth="2" />
          <rect x="41" y="14" width="6" height="22" rx="2" transform="rotate(14 44 25)" fill="#FBBF24" stroke="#3B2322" strokeWidth="2" />
          <path d="M15 29h34l-4 24H19l-4-24z" fill="#EF4444" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="32" cy="41" r="5" fill="#FDE047" />
        </svg>
      );
    case 'chocolate_brownies':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="46" rx="24" ry="8" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <path d="M16 30l14-8 18 8v12l-14 8-18-8V30z" fill="#5C3A21" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M16 30l18 8 14-8" fill="none" stroke="#8C5A34" strokeWidth="2" />
          <path d="M22 24l14-7 16 7v9l-14 7-16-7v-9z" fill="#6F4526" stroke="#3B2322" strokeWidth="2.2" />
        </svg>
      );
    case 'chocolate_chip_cookies':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="26" cy="36" r="15" fill="#E6A962" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="40" cy="27" r="14" fill="#F0B872" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="36" cy="22" r="2.2" fill="#451A03" />
          <circle cx="44" cy="25" r="2.4" fill="#451A03" />
          <circle cx="38" cy="32" r="2.2" fill="#451A03" />
          <circle cx="22" cy="35" r="2.2" fill="#451A03" />
          <circle cx="27" cy="43" r="2" fill="#451A03" />
        </svg>
      );
    case 'pancakes':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="24" ry="7" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <ellipse cx="32" cy="42" rx="18" ry="6" fill="#E69F45" stroke="#3B2322" strokeWidth="2" />
          <ellipse cx="32" cy="34" rx="18" ry="6" fill="#F0B35B" stroke="#3B2322" strokeWidth="2" />
          <ellipse cx="32" cy="26" rx="17" ry="6" fill="#F5C472" stroke="#3B2322" strokeWidth="2" />
          <path d="M22 25c4 3 6 10 9 10s4-5 8-6 5 6 7 4" fill="none" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="27" y="17" width="10" height="6" rx="1.5" fill="#FDE047" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'chocolate_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="24" ry="7" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <rect x="14" y="24" width="36" height="23" rx="4" fill="#6F4526" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M14 27c5 4 9 0 13 4s9-2 13 3 7-3 10 0V24H14v3z" fill="#3F2312" />
          <circle cx="32" cy="18" r="5" fill="#FF4D7D" stroke="#3B2322" strokeWidth="2" />
        </svg>
      );
    case 'strawberry_milkshake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M40 8l-6 15" stroke="#FF4D7D" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21 24h22l-3 28H24l-3-28z" fill="#FDA4AF" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M20 24c0-6 5-9 12-9s12 3 12 9H20z" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <circle cx="32" cy="14" r="4" fill="#E11D48" />
        </svg>
      );
    case 'mango_smoothie':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M39 8l-5 15" stroke="#159A73" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M20 21h24l-3 31H23l-3-31z" fill="#FB923C" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="32" cy="21" rx="12" ry="3.5" fill="#FDE047" stroke="#3B2322" strokeWidth="2" />
        </svg>
      );
    case 'fresh_lemonade':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M38 9l-5 14" stroke="#FF4D7D" strokeWidth="3" strokeLinecap="round" />
          <path d="M20 20h24l-3 32H23l-3-32z" fill="#FEF08A" stroke="#3B2322" strokeWidth="2.5" />
          <rect x="25" y="29" width="7" height="7" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <rect x="33" y="37" width="7" height="7" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <circle cx="43" cy="21" r="6" fill="#FACC15" stroke="#3B2322" strokeWidth="2" />
        </svg>
      );
    case 'cold_coffee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M38 8l-4 14" stroke="#3B2322" strokeWidth="3" strokeLinecap="round" />
          <path d="M21 22h22l-3 30H24l-3-30z" fill="#A97155" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="32" cy="22" rx="11" ry="4" fill="#F5EBE0" stroke="#3B2322" strokeWidth="2" />
          <rect x="26" y="31" width="7" height="7" rx="1.5" fill="#D4A373" stroke="#5C3A21" strokeWidth="1.5" />
        </svg>
      );
    case 'creamy_pasta':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="40" rx="25" ry="12" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M16 36c4-14 28-14 32 0" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3" />
          <path d="M20 38c4-10 20-10 24 0" fill="none" stroke="#FBBF24" strokeWidth="3" />
          <circle cx="32" cy="28" r="3" fill="#22C55E" />
        </svg>
      );
    case 'vegetable_biryani':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 34h44c-2 12-9 18-22 18S12 46 10 34z" fill="#D97706" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M14 34c2-11 9-16 18-16s16 5 18 16H14z" fill="#FEF3C7" stroke="#3B2322" strokeWidth="2" />
          <circle cx="24" cy="28" r="2.2" fill="#F97316" />
          <circle cx="34" cy="25" r="2.2" fill="#22C55E" />
          <circle cx="39" cy="30" r="2" fill="#EA580C" />
        </svg>
      );
    case 'vegetable_fried_rice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 34h40c-2 11-9 17-20 17s-18-6-20-17z" fill="#EF4444" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M15 34c2-10 8-15 17-15s15 5 17 15H15z" fill="#FDE68A" stroke="#3B2322" strokeWidth="2" />
          <circle cx="25" cy="28" r="2.2" fill="#22C55E" />
          <circle cx="35" cy="26" r="2.2" fill="#F97316" />
          <circle cx="31" cy="31" r="2" fill="#EAB308" />
        </svg>
      );
    case 'hakka_noodles':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 34h40c-2 11-9 17-20 17s-18-6-20-17z" fill="#3B2322" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M18 34c2-9 7-13 14-13s12 4 14 13" fill="none" stroke="#FBBF24" strokeWidth="3.5" />
          <path d="M21 34c2-6 6-9 11-9s9 3 11 9" fill="none" stroke="#FDE047" strokeWidth="3" />
          <path d="M36 14l16-4M38 19l15-1" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'masala_dosa':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="41" rx="26" ry="12" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M12 38L44 21l7 16-39 9z" fill="#E69F45" stroke="#3B2322" strokeWidth="2.2" />
          <circle cx="42" cy="43" r="6" fill="#ECFDF5" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="23" cy="44" r="6" fill="#EA580C" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'idli':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="40" rx="25" ry="13" fill="#4ADE80" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="23" cy="35" rx="9" ry="6" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <ellipse cx="35" cy="42" rx="9" ry="6" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <circle cx="43" cy="32" r="5" fill="#D97706" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'pav_bhaji':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="40" rx="25" ry="13" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="24" cy="38" r="10" fill="#EA580C" stroke="#3B2322" strokeWidth="2" />
          <rect x="20" y="34" width="6" height="5" rx="1" fill="#FDE047" />
          <rect x="37" y="29" width="13" height="14" rx="4" fill="#F59E0B" stroke="#3B2322" strokeWidth="2" />
        </svg>
      );
    case 'paneer_roll':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g transform="rotate(-24 32 32)">
            <rect x="12" y="23" width="40" height="18" rx="9" fill="#F6D59A" stroke="#3B2322" strokeWidth="2.5" />
            <rect x="10" y="26" width="8" height="12" rx="3" fill="#EA580C" />
            <circle cx="14" cy="30" r="2.2" fill="#FFFFFF" />
            <circle cx="13" cy="34" r="2" fill="#22C55E" />
          </g>
        </svg>
      );
    case 'fruit_salad':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 34h40c-2 11-9 17-20 17s-18-6-20-17z" fill="#38BDF8" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="23" cy="30" r="6" fill="#FF4D7D" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="33" cy="27" r="6" fill="#FB923C" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="41" cy="31" r="6" fill="#FACC15" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="28" cy="33" r="5" fill="#EF4444" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'ice_cream_sundae':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M21 35h22l-5 15H26l-5-15z" fill="#BAE6FD" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="26" cy="28" r="9" fill="#FFFBEB" stroke="#3B2322" strokeWidth="2" />
          <circle cx="38" cy="28" r="9" fill="#FFFBEB" stroke="#3B2322" strokeWidth="2" />
          <circle cx="32" cy="20" r="9" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <circle cx="32" cy="11" r="4" fill="#E11D48" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'chocolate_waffles':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="44" rx="24" ry="9" fill="#FFFDF9" stroke="#3B2322" strokeWidth="2" />
          <rect x="16" y="18" width="32" height="24" rx="5" fill="#F59E0B" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M24 18v24M32 18v24M40 18v24M16 26h32M16 34h32" stroke="#B45309" strokeWidth="2" />
          <path d="M18 20c5 8 10 3 15 9s9-3 13 3V18H18v2z" fill="#5C3A21" />
        </svg>
      );
    case 'donuts':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="33" r="21" fill="#F59E0B" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="32" cy="31" r="19" fill="#FF7597" />
          <circle cx="32" cy="33" r="7" fill="#FFF8EE" stroke="#3B2322" strokeWidth="2.5" />
          <rect x="22" y="19" width="6" height="2.5" rx="1.2" transform="rotate(-20 25 20)" fill="#FFF3B0" />
          <rect x="38" y="21" width="6" height="2.5" rx="1.2" transform="rotate(30 41 22)" fill="#7CE0BE" />
          <rect x="40" y="37" width="6" height="2.5" rx="1.2" transform="rotate(-35 43 38)" fill="#60A5FA" />
        </svg>
      );
  }
};

export const DisasterIllustration: React.FC<{ id: DisasterId; className?: string }> = ({
  id,
  className = 'w-11 h-11',
}) => {
  switch (id) {
    case 'STOVE_FIRE':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Stove burner base */}
          <rect x="10" y="44" width="44" height="10" rx="4" fill="#475569" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="20" cy="49" r="2.2" fill="#FDA4AF" />
          <circle cx="44" cy="49" r="2.2" fill="#FDE047" />
          {/* Expressive cartoon flame */}
          <path
            d="M32 8c6 10 16 16 16 27a16 16 0 1 1-32 0c0-8 5-14 9-18 0 5 3 8 4 8-1-7 1-12 3-17z"
            fill="#FF4D7D"
            stroke="#3B2322"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 23c4 5 8 9 8 15a8 8 0 1 1-16 0c0-5 4-10 8-15z"
            fill="#FDE047"
          />
          {/* Mischievous eyes */}
          <circle cx="28" cy="36" r="2" fill="#3B2322" />
          <circle cx="36" cy="36" r="2" fill="#3B2322" />
          <path d="M29 40q3 2.5 6 0" stroke="#3B2322" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'HUNGRY_PIGEON':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Flapping wings */}
          <path
            d="M16 32c-8-7-10-16-2-19 5-2 11 4 13 11"
            fill="#94A3B8"
            stroke="#3B2322"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Plump pigeon body */}
          <ellipse cx="34" cy="38" rx="15" ry="12" fill="#CBD5E1" stroke="#3B2322" strokeWidth="2.5" />
          {/* Wing detail */}
          <path d="M28 36c6-3 14-1 17 5-4 5-13 5-17-5z" fill="#64748B" stroke="#3B2322" strokeWidth="2" />
          {/* Head & chef crest */}
          <circle cx="26" cy="22" r="10" fill="#E2E8F0" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="23" cy="20" r="2.2" fill="#3B2322" />
          <circle cx="22.3" cy="19.3" r="0.7" fill="#FFFFFF" />
          {/* Beak */}
          <path d="M16 22l-8 3 8 3z" fill="#F59E0B" stroke="#3B2322" strokeWidth="2" strokeLinejoin="round" />
          {/* Snatched cheese nugget */}
          <rect x="6" y="25" width="7" height="5" rx="1.5" fill="#FACC15" stroke="#3B2322" strokeWidth="1.8" />
          {/* Cute feet */}
          <path d="M30 50v5M38 50v5" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'TOMATO_ATTACK':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Speed motion lines */}
          <path d="M6 20h10M4 32h11M8 44h10" stroke="#FF4D7D" strokeWidth="3" strokeLinecap="round" />
          {/* Flying angry tomato */}
          <circle cx="37" cy="34" r="18" fill="#EF4444" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="31" cy="26" rx="5" ry="2.5" transform="rotate(-25 31 26)" fill="#FCA5A5" />
          {/* Green leafy crown */}
          <path
            d="M37 16c-3-5-8-4-9 0 3 1 5 2 9 2s6-1 9-2c-1-4-6-5-9 0z"
            fill="#16A34A"
            stroke="#3B2322"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Determined eyebrows + face */}
          <path d="M27 29l7 3M47 29l-7 3" stroke="#3B2322" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="31" cy="35" r="2.2" fill="#3B2322" />
          <circle cx="43" cy="35" r="2.2" fill="#3B2322" />
          <path d="M32 42q5-3 10 0" stroke="#3B2322" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'BUTTER_SLIP':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Melted puddle */}
          <ellipse cx="32" cy="48" rx="24" ry="8" fill="#FEF08A" stroke="#3B2322" strokeWidth="2.5" />
          <ellipse cx="45" cy="49" rx="6" ry="2.5" fill="#FACC15" />
          {/* Slippery butter block */}
          <g transform="rotate(-14 32 30)">
            <rect x="17" y="19" width="30" height="20" rx="5" fill="#FDE047" stroke="#3B2322" strokeWidth="2.5" />
            <rect x="20" y="22" width="24" height="5" rx="2" fill="#FEF9C3" />
            {/* Goofy dizzy eyes */}
            <circle cx="27" cy="31" r="2" fill="#3B2322" />
            <circle cx="37" cy="31" r="2" fill="#3B2322" />
            <path d="M29 35c1.5 1.5 4.5 1.5 6 0" stroke="#3B2322" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
          {/* Slip sparkles */}
          <path d="M12 22l3-4M52 24l4-3" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'BLENDER_EXPLOSION':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Popped flying lid */}
          <path d="M19 13h26l-3-5H22l-3 5z" transform="rotate(-15 32 10)" fill="#7C4DFF" stroke="#3B2322" strokeWidth="2.2" />
          {/* Smoothie splash droplets */}
          <circle cx="13" cy="18" r="3.5" fill="#FF4D7D" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="51" cy="17" r="3.5" fill="#FACC15" stroke="#3B2322" strokeWidth="1.8" />
          {/* Shaking blender pitcher */}
          <path d="M20 22h24l-3 22H23l-3-22z" fill="#EAE0FF" stroke="#3B2322" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 30c4-3 16 3 20 0l-2 14H24l-2-14z" fill="#FF7597" />
          {/* Blender base */}
          <rect x="20" y="44" width="24" height="11" rx="4" fill="#7C4DFF" stroke="#3B2322" strokeWidth="2.5" />
          <circle cx="32" cy="49.5" r="3" fill="#FEF08A" stroke="#3B2322" strokeWidth="1.8" />
        </svg>
      );
    case 'POWER_OUTAGE':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Dark kitchen badge */}
          <circle cx="32" cy="32" r="24" fill="#1E293B" stroke="#3B2322" strokeWidth="2.5" />
          {/* Cute sad lightbulb / lightning bolt */}
          <path
            d="M35 12L21 34h10l-3 18 15-22H33l2-18z"
            fill="#FDE047"
            stroke="#3B2322"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="19" r="2.2" fill="#94A3B8" />
          <circle cx="48" cy="44" r="2" fill="#94A3B8" />
        </svg>
      );
  }
};
