import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, takeUntil, tap } from 'rxjs/operators';
import { AnimeStore } from '../../services/anime';
import { Anime } from '../../model/anime.model';
import { SkeletonCard } from '../../components/skeleton-card/skeleton-card';
import { AnimeCard } from '../../components/anime-card/anime-card';

type SortOption = 'TRENDING_DESC' | 'POPULARITY_DESC' | 'SCORE_DESC' | 'START_DATE_DESC';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SkeletonCard, AnimeCard],
  templateUrl: './search.html',
})
export class SearchComponent implements OnInit, OnDestroy {
  store = inject(AnimeStore);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();

  searchControl = new FormControl('');
  selectedGenre = signal<string>('');
  selectedSort = signal<SortOption>('POPULARITY_DESC');
  results = signal<Anime[]>([]);
  loading = signal<boolean>(false);

  readonly sortOptions: { label: string; value: SortOption }[] = [
    { label: 'Most Popular', value: 'POPULARITY_DESC' },
    { label: 'Trending Now', value: 'TRENDING_DESC' },
    { label: 'Highest Rated', value: 'SCORE_DESC' },
    { label: 'Recently Released', value: 'START_DATE_DESC' },
  ];

  ngOnInit() {
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const genre = params.get('genre') || '';
      const sort = (params.get('sort') as SortOption) || 'POPULARITY_DESC';
      this.selectedGenre.set(genre);
      this.selectedSort.set(sort);
      this.runSearch();
    });

    this.searchControl.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        tap(() => this.loading.set(true)),
        switchMap((query) =>
          this.store.searchAnime(query || '', this.selectedGenre() || undefined, this.selectedSort())
        ),
        takeUntil(this.destroy$)
      )
      .subscribe((items) => {
        this.results.set(items);
        this.loading.set(false);
      });
  }

  selectGenre(genre: string) {
    const next = this.selectedGenre() === genre ? '' : genre;
    this.selectedGenre.set(next);
    this.runSearch();
  }

  selectSort(sort: SortOption) {
    this.selectedSort.set(sort);
    this.runSearch();
  }

  clearFilters() {
    this.searchControl.setValue('', { emitEvent: false });
    this.selectedGenre.set('');
    this.selectedSort.set('POPULARITY_DESC');
    this.runSearch();
  }

  private runSearch() {
    this.loading.set(true);
    this.store
      .searchAnime(
        this.searchControl.value || '',
        this.selectedGenre() || undefined,
        this.selectedSort()
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe((items) => {
        this.results.set(items);
        this.loading.set(false);
      });
  }

  onAnimeClick(id: string) {
    this.router.navigate(['/anime', id]);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
