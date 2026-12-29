import { Injectable, signal, computed, effect } from '@angular/core';
import { Anime } from '../model/anime.model';
import { from, of, Observable } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const MEDIA_FIELDS = `
  id
  title {
    english
    romaji
    native
  }
  coverImage {
    extraLarge
    large
  }
  bannerImage
  averageScore
  episodes
  genres
  description(asHtml: false)
  season
  seasonYear
  format
  status
  trailer {
    id
    site
  }
`;

@Injectable({ providedIn: 'root' })
export class AnimeStore {
  // --- STATE SIGNALS ---
  selectedAnimeId = signal<string | null>(null);
  isDarkMode = signal<boolean>(true);

  // Discovery & Search State
  trendingAnime = signal<Anime[]>([]);
  seasonalAnime = signal<Anime[]>([]);
  recentAnime = signal<Anime[]>([]);
  hiddenGems = signal<Anime[]>([]);
  searchResults = signal<Anime[]>([]);
  selectedAnimeDetail = signal<Anime | null>(null);

  // Saved Collection
  myList = signal<string[]>([]);
  savedItemsMap = signal<Record<string, Anime>>({});

  // UI Status
  loading = signal<boolean>(false);
  detailLoading = signal<boolean>(false);
  error = signal<string | null>(null);

  readonly availableGenres = [
    'Action',
    'Adventure',
    'Comedy',
    'Drama',
    'Fantasy',
    'Mystery',
    'Psychological',
    'Romance',
    'Sci-Fi',
    'Slice of Life',
    'Supernatural',
  ];

  // --- COMPUTED SELECTORS ---
  allKnownAnime = computed(() => {
    const combined = [
      ...this.trendingAnime(),
      ...this.seasonalAnime(),
      ...this.recentAnime(),
      ...this.hiddenGems(),
      ...this.searchResults(),
      ...Object.values(this.savedItemsMap()),
    ];
    const detail = this.selectedAnimeDetail();
    if (detail) combined.push(detail);

    return Array.from(new Map(combined.map((item) => [item.id, item])).values());
  });

  currentAnime = computed(() => {
    const id = this.selectedAnimeId();
    if (!id) return null;
    return this.allKnownAnime().find((a) => a.id === id) || null;
  });

  isCurrentAnimeInList = computed(() => {
    const current = this.selectedAnimeId();
    return current ? this.myList().includes(current) : false;
  });

  constructor() {
    this.loadPersistedState();
    this.loadInitialData();

    effect(() => {
      const isDark = this.isDarkMode();
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      document.documentElement.style.colorScheme = 'dark';
    });
  }

  // --- MAPPING HELPERS ---

  private stripHtml(raw?: string | null): string {
    if (!raw) return 'No synopsis available for this title yet.';
    return raw
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private formatStatus(status?: string | null): string {
    switch (status) {
      case 'RELEASING':
        return 'Airing';
      case 'FINISHED':
        return 'Finished';
      case 'NOT_YET_RELEASED':
        return 'Upcoming';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return status || 'Unknown';
    }
  }

  private mapAniListToAnime(data: any): Anime {
    const title = data.title?.english || data.title?.romaji || 'Untitled';
    const cover = data.coverImage?.extraLarge || data.coverImage?.large || '';
    const banner = data.bannerImage || cover;
    const epCount = data.episodes || 0;
    const scoreOutOfTen = data.averageScore ? Number((data.averageScore / 10).toFixed(1)) : 0;
    const trailerUrl =
      data.trailer?.site === 'youtube' && data.trailer?.id
        ? `https://www.youtube.com/embed/${data.trailer.id}`
        : undefined;

    return {
      id: String(data.id),
      title,
      nativeTitle: data.title?.native || undefined,
      coverImage: cover,
      bannerImage: banner,
      rating: scoreOutOfTen,
      episodes: epCount,
      genres: Array.isArray(data.genres) ? data.genres : [],
      description: this.stripHtml(data.description),
      year: data.seasonYear || 2024,
      status: this.formatStatus(data.status),
      season: data.season || undefined,
      format: data.format || undefined,
      trailerUrl,
      episodeList: Array.from({ length: Math.min(epCount || 12, 12) }).map((_, i) => ({
        id: `ep-${data.id}-${i + 1}`,
        number: i + 1,
        title: `Episode ${i + 1}`,
        image: banner || cover,
        duration: '24:00',
      })),
    };
  }

  private async postGraphQL<T = any>(query: string, variables: Record<string, any> = {}): Promise<T> {
    const response = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      throw new Error(`AniList API responded with status ${response.status}`);
    }

    const json = await response.json();
    if (json.errors?.length) {
      throw new Error(json.errors[0].message || 'GraphQL query error');
    }

    return json.data;
  }

  // --- API METHODS ---

  loadInitialData() {
    this.loading.set(true);
    this.error.set(null);

    const query = `
      query HomeDiscovery {
        trending: Page(page: 1, perPage: 10) {
          media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
        seasonal: Page(page: 1, perPage: 10) {
          media(type: ANIME, sort: POPULARITY_DESC, status: RELEASING, isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
        recent: Page(page: 1, perPage: 10) {
          media(type: ANIME, sort: START_DATE_DESC, status_in: [RELEASING, FINISHED], isAdult: false, averageScore_greater: 60) {
            ${MEDIA_FIELDS}
          }
        }
        hiddenGems: Page(page: 1, perPage: 6) {
          media(type: ANIME, sort: SCORE_DESC, averageScore_greater: 78, popularity_lesser: 85000, isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;

    from(this.postGraphQL(query))
      .pipe(
        map((data: any) => ({
          trending: (data.trending?.media || []).map((m: any) => this.mapAniListToAnime(m)),
          seasonal: (data.seasonal?.media || []).map((m: any) => this.mapAniListToAnime(m)),
          recent: (data.recent?.media || []).map((m: any) => this.mapAniListToAnime(m)),
          hiddenGems: (data.hiddenGems?.media || []).map((m: any) => this.mapAniListToAnime(m)),
        })),
        catchError((err: any) => {
          console.error('[AnimeStore] API Error:', err);
          this.error.set('Unable to reach the anime station right now. Please try again.');
          return of(null);
        })
      )
      .subscribe((result) => {
        if (result) {
          this.trendingAnime.set(result.trending);
          this.seasonalAnime.set(result.seasonal);
          this.recentAnime.set(result.recent);
          this.hiddenGems.set(result.hiddenGems);
        }
        this.loading.set(false);
      });
  }

  searchAnime(
    queryText: string,
    genre?: string,
    sort: 'TRENDING_DESC' | 'POPULARITY_DESC' | 'SCORE_DESC' | 'START_DATE_DESC' = 'POPULARITY_DESC'
  ): Observable<Anime[]> {
    const trimmed = queryText.trim();
    const hasFilter = Boolean(trimmed || genre);

    const gql = `
      query SearchAnime($search: String, $genre: String, $sort: [MediaSort]) {
        Page(page: 1, perPage: 20) {
          media(
            type: ANIME
            isAdult: false
            search: $search
            genre: $genre
            sort: $sort
          ) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;

    const variables: Record<string, any> = {
      sort: [hasFilter && trimmed ? 'SEARCH_MATCH' : sort],
    };
    if (trimmed) variables['search'] = trimmed;
    if (genre) variables['genre'] = genre;

    return from(this.postGraphQL(gql, variables)).pipe(
      map((data: any) => {
        const items = (data.Page?.media || []).map((m: any) => this.mapAniListToAnime(m));
        this.searchResults.set(items);
        return items;
      }),
      catchError((err: any) => {
        console.error('[AnimeStore] Search Error:', err);
        return of([]);
      })
    );
  }

  fetchAnimeById(id: string) {
    const existing = this.allKnownAnime().find((a) => a.id === id);
    if (existing) {
      this.selectedAnimeDetail.set(existing);
      return;
    }

    const numericId = Number(id);
    if (!Number.isFinite(numericId)) return;

    this.detailLoading.set(true);
    const gql = `
      query AnimeById($id: Int) {
        Media(id: $id, type: ANIME) {
          ${MEDIA_FIELDS}
        }
      }
    `;

    from(this.postGraphQL(gql, { id: numericId }))
      .pipe(
        switchMap((data: any) => of(data.Media ? this.mapAniListToAnime(data.Media) : null)),
        catchError((err: any) => {
          console.error('[AnimeStore] Detail Fetch Error:', err);
          return of(null);
        })
      )
      .subscribe((anime) => {
        if (anime) {
          this.selectedAnimeDetail.set(anime);
        }
        this.detailLoading.set(false);
      });
  }

  // --- ACTION METHODS ---

  isAnimeInList(animeId: string): boolean {
    return this.myList().includes(animeId);
  }

  toggleMyList(animeId: string, animeObj?: Anime) {
    const itemToSave = animeObj || this.allKnownAnime().find((a) => a.id === animeId);

    this.myList.update((list) => {
      const exists = list.includes(animeId);
      const newList = exists ? list.filter((id) => id !== animeId) : [...list, animeId];
      localStorage.setItem('myList', JSON.stringify(newList));
      return newList;
    });

    this.savedItemsMap.update((currentMap) => {
      const next = { ...currentMap };
      if (this.myList().includes(animeId) && itemToSave) {
        next[animeId] = itemToSave;
      } else {
        delete next[animeId];
      }
      localStorage.setItem('myListItems', JSON.stringify(next));
      return next;
    });
  }

  toggleTheme() {
    this.isDarkMode.update((v) => {
      const newValue = !v;
      localStorage.setItem('darkMode', JSON.stringify(newValue));
      return newValue;
    });
  }

  private loadPersistedState() {
    try {
      const savedList = localStorage.getItem('myList');
      if (savedList) this.myList.set(JSON.parse(savedList));

      const savedMap = localStorage.getItem('myListItems');
      if (savedMap) this.savedItemsMap.set(JSON.parse(savedMap));

      const savedTheme = localStorage.getItem('darkMode');
      if (savedTheme !== null) {
        this.isDarkMode.set(JSON.parse(savedTheme));
      }
    } catch {
      // Ignore malformed localStorage entries
    }
  }
}
