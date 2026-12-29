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
    title: 'Last Train Home — Station',
  },
  {
    path: 'search',
    component: SearchComponent,
    title: 'Explore Anime — Last Train Home',
  },
  {
    path: 'list',
    component: MyList,
    title: 'My Collection — Last Train Home',
  },
  {
    path: 'anime/:id',
    component: AnimeDetails,
    title: 'Anime Details — Last Train Home',
  },
  {
    path: 'watch/:id',
    component: Watch,
    title: 'Watch — Last Train Home',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
