import React from 'react';
import {
  BadgeCheck,
  Building2,
  Cpu,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Landmark,
  Leaf,
  Megaphone,
  Newspaper,
  Rocket,
  Scale,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  BADGE_SPECS,
  resolveAuthorizedBadge,
  type BadgeCategoryKey,
  type BadgeSpec,
} from '../utils/authBadges';
import type { AccountRole, OrgCategoryGroup, OrgSubType } from '../types';

const ICON_MAP: Record<BadgeCategoryKey, React.FC<{ className?: string }>> = {
  individual: UserCheck,
  company: Building2,
  brand: Tag,
  government: Landmark,
  ngo: Users,
  financial: Scale,
  political: Megaphone,
  education: GraduationCap,
  healthcare: HeartPulse,
  news: Newspaper,
  research: FlaskConical,
  entertainment: Sparkles,
  technology: Cpu,
  environment: Leaf,
  innovation: Rocket,
  advertiser: BadgeCheck,
  personnel: ShieldCheck,
};

interface VerificationBadgeProps {
  role: AccountRole;
  orgSubType?: OrgSubType | string;
  orgCategoryGroup?: OrgCategoryGroup | string;
  verificationStatus?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  personnelStatus?: 'active' | 'invited' | 'suspended' | 'revoked';
  affiliatedOrgName?: string;
  affiliatedOrgCategory?: BadgeCategoryKey;
  mode?: 'compact' | 'full' | 'icon_only';
  overrideBadgeKey?: BadgeCategoryKey;
  overrideLabel?: string;
  className?: string;
}

/**
 * Color + Icon + Text Verification Badge.
 * Never relies on color alone (always renders accessible label/title).
 * Strictly hides badge when verification is incomplete (unless explicit preview catalog mode).
 */
export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  role,
  orgSubType,
  orgCategoryGroup,
  verificationStatus,
  emailVerified,
  phoneVerified,
  personnelStatus,
  affiliatedOrgName,
  affiliatedOrgCategory,
  mode = 'compact',
  overrideBadgeKey,
  overrideLabel,
  className = '',
}) => {
  let spec: BadgeSpec;
  let label: string;

  if (overrideBadgeKey) {
    spec = BADGE_SPECS[overrideBadgeKey];
    label = overrideLabel || spec.label;
  } else {
    const resolved = resolveAuthorizedBadge({
      role,
      orgSubType,
      orgCategoryGroup,
      verificationStatus,
      emailVerified,
      phoneVerified,
      personnelStatus,
      affiliatedOrgName,
      affiliatedOrgCategory,
    });
    if (!resolved) return null;
    spec = resolved.badge;
    label = overrideLabel || resolved.customLabel;
  }

  const Icon = ICON_MAP[spec.key] ?? BadgeCheck;

  if (mode === 'icon_only') {
    return (
      <span
        role="img"
        aria-label={label}
        title={`${label} — ${spec.description}`}
        className={`inline-flex items-center justify-center ${spec.ringClass} ${className}`}
      >
        <Icon className="w-4 h-4 shrink-0" />
      </span>
    );
  }

  if (mode === 'compact') {
    return (
      <span
        title={`${label} — ${spec.description}`}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap ${spec.lightClass} ${spec.darkClass} ${className}`}
      >
        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{spec.shortLabel}</span>
      </span>
    );
  }

  return (
    <span
      title={spec.description}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold leading-tight ${spec.lightClass} ${spec.darkClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
