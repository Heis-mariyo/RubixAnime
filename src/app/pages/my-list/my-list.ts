import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AnimeStore } from '../../services/anime';
import { AnimeCard } from '../../components/anime-card/anime-card';

@Component({
  selector: 'app-my-list',
  standalone: true,
  imports: [CommonModule, AnimeCard],
  templateUrl: './my-list.html',
})
export class MyList {
  store = inject(AnimeStore);
  private router = inject(Router);

  savedAnimes = computed(() => {
    const ids = this.store.myList();
    return this.store.allKnownAnime().filter((a) => ids.includes(a.id));
  });

  onAnimeClick(id: string) {
    this.router.navigate(['/anime', id]);
  }

  goHome() {
    this.router.navigate(['/']);
  }

  goExplore() {
    this.router.navigate(['/search']);
  }
}
