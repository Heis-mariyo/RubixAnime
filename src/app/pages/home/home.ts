import { Component, inject, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AnimeStore } from '../../services/anime';
import { SkeletonCard } from '../../components/skeleton-card/skeleton-card';
import { AnimeCard } from '../../components/anime-card/anime-card';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, SkeletonCard, AnimeCard],
  templateUrl: './home.html',
})
export class Home {
  store = inject(AnimeStore);
  private router = inject(Router);

  @ViewChild('seasonalRail') seasonalRail?: ElementRef<HTMLDivElement>;

  activeHeroIndex = signal(0);

  heroSlides = computed(() => this.store.trendingAnime().slice(0, 5));

  featuredAnime = computed(() => {
    const slides = this.heroSlides();
    if (!slides.length) return null;
    const idx = this.activeHeroIndex() % slides.length;
    return slides[idx];
  });

  trendingLead = computed(() => this.store.trendingAnime()[0] ?? null);
  trendingRest = computed(() => this.store.trendingAnime().slice(1, 7));

  nextWatchPick = computed(() => {
    const savedIds = this.store.myList();
    const all = this.store.allKnownAnime();
    if (savedIds.length > 0) {
      const savedMatch = all.find((a) => savedIds.includes(a.id));
      if (savedMatch) return savedMatch;
    }
    return this.store.hiddenGems()[0] ?? this.store.trendingAnime()[2] ?? null;
  });

  setHeroSlide(index: number) {
    this.activeHeroIndex.set(index);
  }

  scrollSeasonal(direction: 'left' | 'right') {
    const el = this.seasonalRail?.nativeElement;
    if (!el) return;
    const offset = direction === 'left' ? -360 : 360;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  }

  onAnimeClick(id: string) {
    this.router.navigate(['/anime', id]);
  }

  onWatchClick(id: string) {
    this.router.navigate(['/watch', id]);
  }

  onExploreGenre(genre: string) {
    this.router.navigate(['/search'], { queryParams: { genre } });
  }

  onExploreAll(sort?: string) {
    this.router.navigate(['/search'], sort ? { queryParams: { sort } } : undefined);
  }
}
