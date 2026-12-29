import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Anime } from '../../model/anime.model';
import { AnimeStore } from '../../services/anime';

@Component({
  selector: 'app-anime-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './anime-card.html',
  styleUrl: './anime-card.css',
})
export class AnimeCard {
  @Input({ required: true }) anime!: Anime;
  @Input() rank?: number;
  @Output() onClick = new EventEmitter<string>();

  private store = inject(AnimeStore);

  isSaved(): boolean {
    return this.store.isAnimeInList(this.anime.id);
  }

  toggleSave(event: Event) {
    event.stopPropagation();
    this.store.toggleMyList(this.anime.id, this.anime);
  }
}
