'use client';

import { useState, useEffect, useMemo, useRef, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Newspaper,
  MapPin,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Globe,
  RefreshCw,
  Radio,
  Leaf,
  DollarSign,
  Shield,
  Zap,
  ExternalLink,
  Clock,
  Target,
  Loader2,
  Search,
  Bookmark,
  BookmarkCheck,
  Share2,
  Grid3x3,
  List,
  Moon,
  Sun,
  X,
  ArrowLeft,
} from 'lucide-react';
import {
  getGlobalAgriNews,
  getLocationAgriNews,
  getLiveAgriNewsUpdate,
  type AgriNewsItem,
  type LocationInfo,
} from '@/lib/agroNewsApi';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

const DEMO_NEWS_FALLBACK: AgriNewsItem[] = [
  {
    id: 'demo_1',
    headline: 'Major festival weekend expected to draw record tourist crowds',
    summary:
      'City authorities have announced extended metro timings, road closures, and crowd-management zones around key attractions.',
    location: 'City Tourism Board',
    category: 'Policy',
    impactScore: 8,
    opportunityAlert: null,
    timestamp: Date.now() - 86400000,
    tags: ['policy', 'subsidy'],
    region: 'Global',
    farmerInsight: 'Plan arrivals earlier in the day and use public transport to avoid road closures.',
    imageUrl: 'https://picsum.photos/800/600?random=1',
    url: 'https://agriculture.gov.in',
  },
  {
    id: 'demo_2',
    headline: 'New shopping district opening with launch offers and concerts',
    summary: 'A large retail complex opens this week with discounts and live performances, expected to increase crowds nearby.',
    location: 'Downtown Retail Hub',
    category: 'Market',
    impactScore: 7,
    opportunityAlert: 'Visit on weekday mornings for quieter experience and easier parking.',
    timestamp: Date.now() - 172800000,
    tags: ['market', 'price'],
    region: 'Global',
    farmerInsight: 'Expect heavier evening traffic and parking demand around the new complex.',
    imageUrl: 'https://picsum.photos/800/600?random=2',
    url: 'https://fci.gov.in',
  },
  {
    id: 'demo_3',
    headline: 'Theme park extends night hours with light show',
    summary: 'A major attraction is adding evening shows, shifting some crowds from daytime to late evening.',
    location: 'City Theme Park',
    category: 'Technology',
    impactScore: 6,
    opportunityAlert: null,
    timestamp: Date.now() - 259200000,
    tags: ['technology'],
    region: 'Global',
    farmerInsight: 'Families may prefer later slots; mornings could become less crowded on weekdays.',
    imageUrl: 'https://picsum.photos/800/600?random=3',
    url: '#',
  },
  {
    id: 'demo_4',
    headline: 'Heavy rain alert issued for coastal tourist belt',
    summary: 'Weather department predicts intense showers that may disrupt outdoor sightseeing and boat tours.',
    location: 'National Weather Service',
    category: 'Environment',
    impactScore: 7,
    opportunityAlert: null,
    timestamp: Date.now() - 345600000,
    tags: ['climate'],
    region: 'Global',
    farmerInsight: 'Carry rain gear and allow buffer time for traffic delays and attraction closures.',
    imageUrl: 'https://picsum.photos/800/600?random=4',
    url: 'https://mausam.imd.gov.in',
  },
  {
    id: 'demo_5',
    headline: 'Visa-on-arrival changes expected to increase inbound tourists',
    summary: 'Relaxed entry rules for select countries are projected to boost visitor numbers over the next quarter.',
    location: 'Immigration Authority',
    category: 'Policy',
    impactScore: 8,
    opportunityAlert: 'Book tickets and hotels earlier for peak seasons as demand rises.',
    timestamp: Date.now() - 432000000,
    tags: ['policy', 'subsidy'],
    region: 'Global',
    farmerInsight: 'Popular landmarks may see longer queues; look for lesser-known alternatives nearby.',
    imageUrl: 'https://picsum.photos/800/600?random=5',
    url: 'https://pmkisan.gov.in',
  },
];

const categoryStyles: Record<
  string,
  { bg: string; text: string; border: string; glow: string; badge: string }
> = {
  Policy: {
    bg: 'bg-blue-500/10',
    text: 'text-blue-700',
    border: 'border-blue-500/30',
    glow: 'hover:shadow-blue-500/20',
    badge: 'bg-blue-500',
  },
  Market: {
    bg: 'bg-green-500/10',
    text: 'text-green-700',
    border: 'border-green-500/30',
    glow: 'hover:shadow-green-500/20',
    badge: 'bg-green-500',
  },
  Environment: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-700',
    border: 'border-emerald-500/30',
    glow: 'hover:shadow-emerald-500/20',
    badge: 'bg-emerald-500',
  },
  Technology: {
    bg: 'bg-amber-500/10',
    text: 'text-amber-700',
    border: 'border-amber-500/30',
    glow: 'hover:shadow-amber-500/20',
    badge: 'bg-amber-500',
  },
};

const categoryIcons: Record<string, typeof Globe> = {
  Policy: Shield,
  Market: DollarSign,
  Environment: Leaf,
  Technology: Zap,
};

const CROWD_FACTOR_KEYWORDS = [
  'holiday',
  'holidays',
  'festival',
  'festivals',
  'weekend',
  'weekends',
  'time of day',
  'morning',
  'evening',
  'night',
  'weather',
  'rain',
  'rainfall',
  'storm',
  'heatwave',
  'temperature',
  'tourist season',
  'tourism season',
  'peak season',
  'off-season',
  'school holiday',
  'college holiday',
  'public holiday',
  'public event',
  'concert',
  'concerts',
  'sport',
  'match',
  'tournament',
  'religious gathering',
  'pilgrimage',
  'traffic',
  'road closure',
  'road closed',
  'diversion',
  'public transport',
  'metro',
  'subway',
  'train',
  'bus',
  'flight',
  'airport',
  'hotel booking',
  'hotel occupancy',
  'booking surge',
  'tourist',
  'tourists',
  'crowd',
  'crowds',
  'queue',
  'queues',
  'viral',
  'trending',
  'social media',
  'instagram',
  'influencer',
  'promotion',
  'promo',
  'discount',
  'offer',
  'sale',
  'travel package',
  'tourism promotion',
  'population density',
  'parking',
  'accessibility',
  'road access',
  'economic slowdown',
  'recession',
  'strike',
  'transport strike',
  'curfew',
  'restriction',
  'lockdown',
  'safety alert',
  'warning',
  'natural disaster',
  'earthquake',
  'flood',
  'landslide',
  'cyclone',
  'hurricane',
  'pollution',
  'air quality',
  'accident',
  'traffic accident',
  'media coverage',
  'news coverage',
  'review',
  'ratings',
  'new attraction',
  'grand opening',
  'opening soon',
  'school excursion',
  'field trip',
  'cultural event',
  'parade',
  'government event',
  'political rally',
];

function matchesCrowdFactors(news: AgriNewsItem): boolean {
  const text = (
    (news.headline || '') +
    ' ' +
    (news.summary || '') +
    ' ' +
    (news.farmerInsight || '') +
    ' ' +
    (news.tags || []).join(' ')
  ).toLowerCase();

  return CROWD_FACTOR_KEYWORDS.some((kw) => text.includes(kw));
}

function calculateReadingTime(text: string): number {
  return Math.ceil((text.split(/\s+/).length || 1) / 200);
}

function shareArticle(news: AgriNewsItem, platform: 'twitter' | 'facebook' | 'linkedin') {
  const url = news.url || window.location.href;
  const text = `${news.headline} - #Agriculture #AgriTech`;
  const shareUrls = {
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };
  window.open(shareUrls[platform], '_blank', 'width=600,height=400');
}

interface NewsCardProps {
  news: AgriNewsItem;
  index: number;
  isLive?: boolean;
  isBookmarked: boolean;
  onBookmark: () => void;
  viewMode: 'grid' | 'list';
  isDarkMode: boolean;
}

function EnhancedNewsCard({
  news,
  index,
  isLive = false,
  isBookmarked,
  onBookmark,
  viewMode,
  isDarkMode,
}: NewsCardProps) {
  const [showShare, setShowShare] = useState(false);
  const CategoryIcon = categoryIcons[news.category] || Globe;
  const style = categoryStyles[news.category] || categoryStyles.Market;
  const impactColor =
    (news.impactScore || 0) >= 8
      ? 'text-red-600'
      : (news.impactScore || 0) >= 6
      ? 'text-orange-600'
      : 'text-blue-600';
  const readingTime = calculateReadingTime(news.summary + (news.farmerInsight || ''));
  const imageUrl = news.imageUrl || `https://picsum.photos/800/600?random=${(news.id || '').length % 20}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={viewMode === 'list' ? 'col-span-full' : ''}
    >
      <Card
        className={`group relative h-full overflow-hidden border shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${style.glow} ${
          isDarkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white'
        } ${isLive ? 'ring-2 ring-red-500' : ''}`}
      >
        <CardContent className={`h-full p-0 ${viewMode === 'list' ? 'flex flex-row gap-6' : 'flex flex-col'}`}>
          <div
            className={`relative overflow-hidden ${
              viewMode === 'list' ? 'w-72 shrink-0' : 'h-48 w-full'
            }`}
          >
            <img
              src={imageUrl}
              alt={news.headline}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              onError={(e) => {
                const t = e.target as HTMLImageElement;
                t.src = 'https://picsum.photos/800/600?random=1';
              }}
            />
            <div className="absolute left-2 top-2">
              <Badge className={`${style.badge} text-white px-2 py-1 text-xs`}>
                <CategoryIcon className="mr-1 h-3 w-3" />
                {news.category}
              </Badge>
            </div>
            {(news.impactScore || 0) >= 7 && (
              <div className="absolute right-2 top-2">
                <div className={`rounded-full p-1.5 ${isDarkMode ? 'bg-gray-900/90' : 'bg-white/90'}`}>
                  <TrendingUp className={`h-4 w-4 ${impactColor}`} />
                </div>
              </div>
            )}
            {isLive && (
              <Badge className="absolute bottom-2 left-2 flex items-center gap-1 bg-red-500 px-2 py-1 text-xs text-white">
                <Radio className="h-3 w-3" /> LIVE
              </Badge>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span>{readingTime} min read</span>
                <span className="mx-1">·</span>
                <MapPin className="h-3.5 w-3.5" />
                <span>{news.location}</span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onBookmark}>
                  {isBookmarked ? (
                    <BookmarkCheck className="h-4 w-4 fill-amber-500 text-amber-500" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </Button>
                <div className="relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setShowShare(!showShare)}
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                  {showShare && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute right-0 top-10 z-10 flex gap-1 rounded-lg border bg-background p-2 shadow-lg"
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => shareArticle(news, 'twitter')}
                      >
                        𝕏
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => shareArticle(news, 'facebook')}
                      >
                        f
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => shareArticle(news, 'linkedin')}
                      >
                        in
                      </Button>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
            <h3
              className={`line-clamp-2 text-lg font-bold leading-tight ${
                isDarkMode ? 'text-gray-100' : 'text-gray-900'
              }`}
            >
              {news.headline}
            </h3>
            <p
              className={`line-clamp-3 text-sm leading-relaxed ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}
            >
              {news.summary}
            </p>
            {news.farmerInsight && (
              <div className="rounded-r border-l-4 border-green-500 bg-green-500/10 p-2 text-xs">
                <p className="mb-0.5 flex items-center gap-1 font-semibold text-green-800 dark:text-green-400">
                  <Target className="h-3 w-3" /> For Visitors
                </p>
                <p className="line-clamp-2 text-green-700 dark:text-green-300">{news.farmerInsight}</p>
              </div>
            )}
            {news.opportunityAlert && (
              <div className="rounded-r border-l-4 border-amber-500 bg-amber-500/10 p-2 text-xs">
                <p className="mb-0.5 flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-400">
                  <Sparkles className="h-3 w-3" /> Opportunity
                </p>
                <p className="line-clamp-2 text-amber-700 dark:text-amber-300">{news.opportunityAlert}</p>
              </div>
            )}
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(news.tags || []).slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  #{tag}
                </span>
              ))}
            </div>
            {news.url && (
              <a href={news.url} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                <Button size="sm" className="flex w-full items-center justify-center gap-2">
                  Read Full Article <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function AgroNewsLivePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [globalNews, setGlobalNews] = useState<AgriNewsItem[]>([]);
  const [locationNews, setLocationNews] = useState<AgriNewsItem[]>([]);
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [liveUpdate, setLiveUpdate] = useState<AgriNewsItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'latest' | 'impact' | 'alphabet'>('latest');
  const [isDarkMode, setIsDarkMode] = useState(false);

  const categories = [
    { id: 'all', name: 'All', icon: Globe },
    { id: 'Policy', name: 'Policy', icon: Shield },
    { id: 'Market', name: 'Market', icon: DollarSign },
    { id: 'Environment', name: 'Environment', icon: Leaf },
    { id: 'Technology', name: 'Technology', icon: Zap },
  ];

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('agro-news-bookmarks') : null;
    if (saved) {
      try {
        setBookmarkedIds(new Set(JSON.parse(saved)));
      } catch {
        // ignore
      }
    }
    const dark = typeof window !== 'undefined' && localStorage.getItem('agro-news-dark') === 'true';
    setIsDarkMode(dark);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('agro-news-bookmarks', JSON.stringify([...bookmarkedIds]));
  }, [bookmarkedIds]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('agro-news-dark', isDarkMode.toString());
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const loadGlobalNews = async () => {
    try {
      setIsLoading(true);
      const response = await getGlobalAgriNews({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        limit: 15,
      });
      let list = response.news || [];
      if (list.length === 0 && response.success) {
        const retry = await getGlobalAgriNews({
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          limit: 15,
        });
        list = retry.news || [];
      }
      if (list.length === 0) {
        list = DEMO_NEWS_FALLBACK;
        toast({
        title: 'Showing demo crowd-impact news',
        description: 'Backend returned no articles. Start backend (port 5000) for live crowd-related updates.',
        });
      } else {
        toast({
        title: 'Loaded',
        description: `${list.length} crowd-impact news updates`,
        });
      }
      setGlobalNews(list);
    } catch (error) {
      console.error('Failed to load global news:', error);
      setGlobalNews(DEMO_NEWS_FALLBACK);
      toast({
        title: 'Using demo news',
        description: 'Could not reach crowd news backend. Start server for live crowd-impact news.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGlobalNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFirstCategoryRun = useRef(true);
  useEffect(() => {
    if (isFirstCategoryRun.current) {
      isFirstCategoryRun.current = false;
      return;
    }
    loadGlobalNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const detectUserLocation = async () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      toast({
        title: 'Not supported',
        description: 'Geolocation is not supported by your browser.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await getLocationAgriNews({ latitude, longitude });
          setLocationInfo(response.location);
          setLocationNews(response.news || []);
          toast({
            title: 'Location detected',
            description: `${response.location.city}, ${response.location.state} · ${
              response.location.agricultureRegion || 'Agriculture region'
            }`,
          });
        } catch (error) {
          console.error('Location news error:', error);
          toast({
            title: 'Local news unavailable',
            description:
              'Could not reach the AgroScope news backend. Make sure the server (port 5000) is running or NEXT_PUBLIC_AGRO_NEWS_API_URL is set.',
            variant: 'destructive',
          });
        } finally {
          setIsLoadingLocation(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast({
          title: 'Showing global news',
          description: 'Allow location in browser (over HTTPS) for local news, or browse below.',
        });
        setIsLoadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    if (globalNews.length > 0 && !locationInfo) detectUserLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalNews.length]);

  useEffect(() => {
    const interval = setInterval(() => {
      getLiveAgriNewsUpdate()
        .then((update) => {
          if (update?.news?.headline) {
            setLiveUpdate(update.news);
            setTimeout(() => setLiveUpdate(null), 10000);
          }
        })
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadGlobalNews();
    if (locationInfo) await detectUserLocation();
    setIsRefreshing(false);
    toast({ title: 'Refreshed', description: 'News updated.' });
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const processedNews = useMemo(() => {
    let combined = [...globalNews];
    if (locationNews.length > 0) combined = [...locationNews, ...globalNews];
    const seen = new Set<string>();
    combined = combined.filter((item) => {
      const id = String(item.id || '');
      if (!id) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    // Keep only items that mention at least one crowd-impact factor, so the feed stays relevant.
    combined = combined.filter((item) => matchesCrowdFactors(item));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      combined = combined.filter(
        (n) =>
          (n.headline || '').toLowerCase().includes(q) ||
          (n.summary || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    switch (sortBy) {
      case 'impact':
        combined.sort((a, b) => (b.impactScore || 0) - (a.impactScore || 0));
        break;
      case 'alphabet':
        combined.sort((a, b) => (a.headline || '').localeCompare(b.headline || ''));
        break;
      default:
        combined.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    return combined;
  }, [globalNews, locationNews, searchQuery, sortBy]);

  const localProcessedNews = useMemo(() => {
    let local = [...locationNews];
    const seen = new Set<string>();
    local = local.filter((item) => {
      const id = String(item.id || '');
      if (!id) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      local = local.filter(
        (n) =>
          (n.headline || '').toLowerCase().includes(q) ||
          (n.summary || '').toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case 'impact':
        local.sort((a, b) => (b.impactScore || 0) - (a.impactScore || 0));
        break;
      case 'alphabet':
        local.sort((a, b) => (a.headline || '').localeCompare(b.headline || ''));
        break;
      default:
        local.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
    return local.filter((item) => matchesCrowdFactors(item));
  }, [locationNews, searchQuery, sortBy]);

  const globalProcessedNews = useMemo(() => {
    const localIds = new Set(localProcessedNews.map((i) => i.id));
    return processedNews.filter((i) => !localIds.has(i.id));
  }, [processedNews, localProcessedNews]);

  const stats = [
    { icon: Newspaper, value: processedNews.length, label: 'Total News', color: 'text-blue-600' },
    { icon: BookmarkCheck, value: bookmarkedIds.size, label: 'Bookmarked', color: 'text-amber-600' },
    {
      icon: TrendingUp,
      value: processedNews.filter((n) => (n.impactScore || 0) >= 8).length,
      label: 'High Impact',
      color: 'text-red-600',
    },
    {
      icon: Sparkles,
      value: processedNews.filter((n) => n.opportunityAlert).length,
      label: 'Opportunities',
      color: 'text-green-600',
    },
  ];

  return (
    <div
      className={`min-h-screen transition-colors ${
        isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-green-50 via-emerald-50 to-blue-50'
      }`}
    >
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Newspaper className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-bold">News Nearby</h1>
                <p className="text-xs text-muted-foreground">
                  Real-time local news and events that can affect visitor crowds and travel conditions.
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsDarkMode(!isDarkMode)}>
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
              <RefreshCw className={`mr-1 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            {!locationInfo && (
              <Button
                variant="outline"
                size="sm"
                onClick={detectUserLocation}
                disabled={isLoadingLocation}
              >
                {isLoadingLocation ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                <span className="ml-1 hidden sm:inline">Get Nearby News</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Live banner */}
      <AnimatePresence>
        {liveUpdate && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="border-b bg-amber-50/90 py-2 text-sm text-amber-900"
          >
            <div className="container mx-auto flex items-center justify-between gap-3 px-4">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-red-500" />
                <span className="font-semibold">Live alert:</span>
                <span className="line-clamp-1">{liveUpdate.headline}</span>
              </div>
              <button
                type="button"
                className="text-xs text-amber-900/70 hover:text-amber-900"
                onClick={() => setLiveUpdate(null)}
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="container mx-auto px-4 py-4">
        <div className="relative max-w-2xl">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by headline, content, or tags..."
            value={searchQuery}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
            className="h-12 rounded-xl pl-10 pr-10"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 p-0"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="container mx-auto px-4 pb-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label} className={isDarkMode ? 'bg-gray-800/50 border-gray-700' : ''}>
              <CardContent className="p-4 text-center">
                <stat.icon className={`mx-auto mb-2 h-6 w-6 ${stat.color}`} />
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Location banner */}
      {locationInfo && (
        <div className="container mx-auto px-4 pb-4">
          <Card
            className={
              isDarkMode ? 'bg-green-900/20 border-green-700' : 'bg-green-50 border-green-200'
            }
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-6 w-6 shrink-0 text-green-600" />
                <div>
                  <p className="font-semibold">
                    📍 {locationInfo.city}, {locationInfo.state}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    🌾 {locationInfo.agricultureRegion}
                  </p>
                  {locationInfo.insight && (
                    <p className="mt-2 whitespace-pre-line text-sm">{locationInfo.insight}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category + Sort + View */}
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Button
              key={cat.id}
              size="sm"
              variant={selectedCategory === cat.id ? 'default' : 'outline'}
              className="gap-1"
              onClick={() => setSelectedCategory(cat.id)}
            >
              <cat.icon className="h-4 w-4" />
              <span>{cat.name}</span>
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select
            className="h-9 rounded-md border bg-background px-2 text-xs text-foreground"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          >
            <option value="latest">Latest first</option>
            <option value="impact">High impact first</option>
            <option value="alphabet">A–Z</option>
          </select>
          <div className="flex items-center rounded-md border bg-background p-0.5">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setViewMode('grid')}
            >
              <Grid3x3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 pb-10">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : processedNews.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
            <AlertCircle className="h-8 w-8" />
            <p>No news found for the selected filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {localProcessedNews.length > 0 && (
              <div className="md:col-span-2">
                <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
                  Local highlights
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {localProcessedNews.map((news, index) => (
                    <EnhancedNewsCard
                      key={news.id || index}
                      news={news}
                      index={index}
                      isLive={news.isLive}
                      isBookmarked={bookmarkedIds.has(String(news.id))}
                      onBookmark={() => toggleBookmark(String(news.id))}
                      viewMode={viewMode}
                      isDarkMode={isDarkMode}
                    />
                  ))}
                </div>
              </div>
            )}

            {globalProcessedNews.map((news, index) => (
              <EnhancedNewsCard
                key={news.id || index}
                news={news}
                index={index}
                isLive={news.isLive}
                isBookmarked={bookmarkedIds.has(String(news.id))}
                onBookmark={() => toggleBookmark(String(news.id))}
                viewMode={viewMode}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

