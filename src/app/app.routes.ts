import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { SearchComponent } from './pages/search/search';
import { AnimeDetails } from './pages/anime-details/anime-details';
import { MyList } from './pages/my-list/my-list';
import { Watch } from './pages/watch/watch';

export const routes: Routes = [
  {
    path: '',
    component: Home,
    title: 'Rubix Anime',
  },
  {
    path: 'search',
    component: SearchComponent,
    title: 'Explore Anime — Rubix Anime',
  },
  {
    path: 'list',
    component: MyList,
    title: 'My Collection — Rubix Anime',
  },
  {
    path: 'anime/:id',
    component: AnimeDetails,
    title: 'Anime Details — Rubix Anime',
  },
  {
    path: 'watch/:id',
    component: Watch,
    title: 'Watch — Rubix Anime',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
