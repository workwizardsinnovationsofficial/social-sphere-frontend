import type { AnalyticsPoint, DateRangeKey, PlatformComparisonPoint } from '../types';

export const DEMO_ANALYTICS_SERIES: Record<DateRangeKey, AnalyticsPoint[]> = {
  '7d': [
    { dateLabel: 'Dec 04', followers: 127900, likes: 1420, comments: 168, shares: 215, reach: 18400, impressions: 27900 },
    { dateLabel: 'Dec 05', followers: 128350, likes: 1610, comments: 192, shares: 248, reach: 20100, impressions: 30400 },
    { dateLabel: 'Dec 06', followers: 128900, likes: 1490, comments: 175, shares: 229, reach: 19200, impressions: 28800 },
    { dateLabel: 'Dec 07', followers: 129420, likes: 1840, comments: 221, shares: 312, reach: 23600, impressions: 35200 },
    { dateLabel: 'Dec 08', followers: 129880, likes: 2190, comments: 264, shares: 384, reach: 28400, impressions: 41200 },
    { dateLabel: 'Dec 09', followers: 130240, likes: 1960, comments: 238, shares: 340, reach: 25800, impressions: 38100 },
    { dateLabel: 'Dec 10', followers: 130670, likes: 2310, comments: 284, shares: 410, reach: 30200, impressions: 44600 },
  ],
  '30d': [
    { dateLabel: 'Nov 12', followers: 118400, likes: 6200, comments: 710, shares: 940, reach: 82000, impressions: 124000 },
    { dateLabel: 'Nov 17', followers: 120800, likes: 6850, comments: 790, shares: 1020, reach: 89400, impressions: 136200 },
    { dateLabel: 'Nov 22', followers: 123100, likes: 7120, comments: 845, shares: 1150, reach: 94100, impressions: 142800 },
    { dateLabel: 'Nov 27', followers: 125400, likes: 7890, comments: 910, shares: 1280, reach: 102500, impressions: 155400 },
    { dateLabel: 'Dec 02', followers: 127600, likes: 8340, comments: 980, shares: 1390, reach: 110200, impressions: 168900 },
    { dateLabel: 'Dec 06', followers: 129200, likes: 8920, comments: 1040, shares: 1480, reach: 118600, impressions: 179400 },
    { dateLabel: 'Dec 10', followers: 130670, likes: 9640, comments: 1135, shares: 1620, reach: 126800, impressions: 192300 },
  ],
  '90d': [
    { dateLabel: 'Sep W3', followers: 98200, likes: 16400, comments: 1850, shares: 2420, reach: 215000, impressions: 328000 },
    { dateLabel: 'Oct W1', followers: 104500, likes: 18200, comments: 2040, shares: 2790, reach: 242000, impressions: 369000 },
    { dateLabel: 'Oct W3', followers: 110900, likes: 20100, comments: 2290, shares: 3110, reach: 268000, impressions: 412000 },
    { dateLabel: 'Nov W1', followers: 116800, likes: 22400, comments: 2560, shares: 3480, reach: 294000, impressions: 451000 },
    { dateLabel: 'Nov W3', followers: 122900, likes: 24900, comments: 2890, shares: 3890, reach: 326000, impressions: 498000 },
    { dateLabel: 'Dec W1', followers: 127800, likes: 27300, comments: 3180, shares: 4320, reach: 358000, impressions: 546000 },
    { dateLabel: 'Dec 10', followers: 130670, likes: 29450, comments: 3460, shares: 4710, reach: 384000, impressions: 589000 },
  ],
};

export const DEMO_PLATFORM_COMPARISON: Record<DateRangeKey, PlatformComparisonPoint[]> = {
  '7d': [
    { platform: 'Instagram', followers: 42800, engagement: 5420, reach: 58400, impressions: 84200 },
    { platform: 'Facebook', followers: 28400, engagement: 2810, reach: 36200, impressions: 51900 },
    { platform: 'LinkedIn', followers: 19650, engagement: 3190, reach: 29800, impressions: 44600 },
    { platform: 'X', followers: 15200, engagement: 2240, reach: 24100, impressions: 39400 },
    { platform: 'YouTube', followers: 11800, engagement: 1860, reach: 19200, impressions: 28600 },
    { platform: 'Pinterest', followers: 8900, engagement: 1240, reach: 14800, impressions: 21500 },
  ],
  '30d': [
    { platform: 'Instagram', followers: 42800, engagement: 21800, reach: 228000, impressions: 341000 },
    { platform: 'Facebook', followers: 28400, engagement: 11400, reach: 142000, impressions: 204000 },
    { platform: 'LinkedIn', followers: 19650, engagement: 13900, reach: 126000, impressions: 189000 },
    { platform: 'X', followers: 15200, engagement: 9200, reach: 98000, impressions: 158000 },
    { platform: 'YouTube', followers: 11800, engagement: 7800, reach: 81000, impressions: 121000 },
    { platform: 'Pinterest', followers: 8900, engagement: 5100, reach: 62000, impressions: 94000 },
  ],
  '90d': [
    { platform: 'Instagram', followers: 42800, engagement: 64200, reach: 682000, impressions: 1020000 },
    { platform: 'Facebook', followers: 28400, engagement: 34600, reach: 424000, impressions: 618000 },
    { platform: 'LinkedIn', followers: 19650, engagement: 41200, reach: 378000, impressions: 564000 },
    { platform: 'X', followers: 15200, engagement: 27900, reach: 294000, impressions: 472000 },
    { platform: 'YouTube', followers: 11800, engagement: 23400, reach: 241000, impressions: 362000 },
    { platform: 'Pinterest', followers: 8900, engagement: 15800, reach: 188000, impressions: 284000 },
  ],
};
