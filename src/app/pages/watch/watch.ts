import { Component, inject, OnInit, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AnimeStore } from '../../services/anime';

@Component({
  selector: 'app-watch',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './watch.html',
})
export class Watch implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  store = inject(AnimeStore);

  safeUrl = signal<SafeResourceUrl | null>(null);
  currentTitle = signal<string>('Loading...');
  hasOfficialTrailer = signal<boolean>(false);

  constructor() {
    effect(() => {
      const anime = this.store.currentAnime();
      if (anime) {
        this.currentTitle.set(anime.title);
        if (anime.trailerUrl) {
          this.hasOfficialTrailer.set(true);
          this.safeUrl.set(
            this.sanitizer.bypassSecurityTrustResourceUrl(`${anime.trailerUrl}?autoplay=0&rel=0`)
          );
        } else {
          this.hasOfficialTrailer.set(false);
          const query = encodeURIComponent(`${anime.title} official anime trailer`);
          this.safeUrl.set(
            this.sanitizer.bypassSecurityTrustResourceUrl(
              `https://www.youtube.com/embed?listType=search&list=${query}`
            )
          );
        }
      }
    });
  }

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.store.selectedAnimeId.set(id);
        this.store.fetchAnimeById(id);
      }
    });
  }

  goBack() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.router.navigate(['/anime', id]);
    } else {
      this.router.navigate(['/']);
    }
  }
}
