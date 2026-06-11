export const PLAN_LIMITS = {
  free:  { practice: 5,    lessons: 5,    zen: 5    },
  basic: { practice: 15,   lessons: 15,   zen: 15   },
  pro:   { practice: 35,   lessons: 35,   zen: 35   },
  ultra: { practice: 75,   lessons: 75,   zen: 75   },
  max:   { practice: null, lessons: null, zen: null  },
};

export function isWithinLimit(tier, type, currentUsage) {
  const limit = PLAN_LIMITS[tier ?? 'free']?.[type];
  if (limit === null || limit === undefined) return true;
  return currentUsage < limit;
}
