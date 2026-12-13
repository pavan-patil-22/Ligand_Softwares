import React from 'react';
import * as Icons from 'lucide-react';

const { Code, icons: LucideIconsMap } = Icons;

const isValidIconComponent = (comp) => {
  if (!comp) return false;
  if (typeof comp === 'function') return true;
  if (typeof comp === 'object' && comp.$$typeof) return true;
  return false;
};

// Build a normalized lowercase map of all Lucide icons (standard + aliases)
const normalizedIconMap = new Map();

if (LucideIconsMap && typeof LucideIconsMap === 'object') {
  Object.entries(LucideIconsMap).forEach(([key, comp]) => {
    if (isValidIconComponent(comp)) {
      normalizedIconMap.set(key.toLowerCase(), { name: key, component: comp });
    }
  });
}

Object.entries(Icons).forEach(([key, comp]) => {
  if (
    key === 'default' ||
    key === 'icons' ||
    key === 'createLucideIcon' ||
    key.endsWith('Icon') ||
    key.startsWith('Lucide')
  ) {
    return;
  }
  if (isValidIconComponent(comp)) {
    const lower = key.toLowerCase();
    if (!normalizedIconMap.has(lower)) {
      normalizedIconMap.set(lower, { name: key, component: comp });
    }
  }
});

export const ALL_LUCIDE_ICON_NAMES = Array.from(normalizedIconMap.values())
  .map((entry) => entry.name)
  .sort();

/**
 * Clean user-supplied icon input (supports PascalCase, kebab-case, snake_case,
 * spaces, lowercase, JSX tags like `<BrainCircuit />`, or trailing `Icon`).
 */
const cleanIconQuery = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  let str = raw.trim();

  // Extract name if pasted as JSX like `<BrainCircuit className="..." />`
  const jsxMatch = str.match(/^<\s*([A-Za-z0-9_-]+)/);
  if (jsxMatch) {
    str = jsxMatch[1];
  }

  return str.trim();
};

const toPascalCase = (str) =>
  str
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');

export const isImageIconUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  return /^(https?:\/\/|data:image\/|\/)/i.test(trimmed);
};

export const resolveIcon = (name) => {
  const cleaned = cleanIconQuery(name);
  if (!cleaned) return null;

  // 1. Direct exact lookup
  if (LucideIconsMap && isValidIconComponent(LucideIconsMap[cleaned])) {
    return { name: cleaned, component: LucideIconsMap[cleaned] };
  }
  if (isValidIconComponent(Icons[cleaned])) {
    return { name: cleaned, component: Icons[cleaned] };
  }

  // 2. PascalCase conversion (e.g. "brain-circuit" -> "BrainCircuit")
  const pascal = toPascalCase(cleaned);
  if (pascal) {
    if (LucideIconsMap && isValidIconComponent(LucideIconsMap[pascal])) {
      return { name: pascal, component: LucideIconsMap[pascal] };
    }
    if (isValidIconComponent(Icons[pascal])) {
      return { name: pascal, component: Icons[pascal] };
    }
  }

  // 3. Case-insensitive & separator-stripped lookup (e.g. "braincircuit" or "user_check")
  const flatLower = cleaned.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  if (normalizedIconMap.has(flatLower)) {
    return normalizedIconMap.get(flatLower);
  }

  // 4. Strip optional "Lucide" prefix or "Icon" suffix
  const stripped = flatLower.replace(/^lucide/, '').replace(/icon$/, '');
  if (stripped && normalizedIconMap.has(stripped)) {
    return normalizedIconMap.get(stripped);
  }

  return null;
};

export default function DynamicIcon({ name, className = 'w-6 h-6' }) {
  if (isImageIconUrl(name)) {
    return (
      <img
        src={name.trim()}
        alt="Service icon"
        className={`${className} object-contain`}
      />
    );
  }

  const resolved = resolveIcon(name);
  if (!resolved) {
    return <Code className={className} />;
  }

  const IconComponent = resolved.component;
  return <IconComponent className={className} />;
}
