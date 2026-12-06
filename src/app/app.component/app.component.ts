import { Component, computed, effect, ElementRef, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CarService } from '../services/car.service';
import { DemoSessionService } from '../services/demo-session.service';
import { ProfileMediaService } from '../services/profile-media.service';
import { HelpAssistantService } from '../services/help-assistant.service';
import { SupportAssistantComponent } from '../components/support-assistant.component/support-assistant.component';

type ProfileMediaKind = 'image' | 'video';

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PROFILE_VIDEO_SIZE = 50 * 1024 * 1024;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SupportAssistantComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnDestroy {
  menuOpen = signal(false);
  carService = inject(CarService);
  authService = inject(DemoSessionService);
  private readonly profileMediaService = inject(ProfileMediaService);
  readonly helpAssistant = inject(HelpAssistantService);
  private router = inject(Router);
  profileMenuOpen = signal(false);
  profileEditorOpen = signal(false);
  profileImageUrl = signal<string | null>(null);
  profileVideoUrl = signal<string | null>(null);
  profileMediaLoaded = signal(false);
  profileMediaBusy = signal(false);
  profileMediaError = signal('');
  searchQuery = signal('');
  searchOpen = signal(false);
  currentYear = new Date().getFullYear();
  private imageObjectUrl: string | null = null;
  private videoObjectUrl: string | null = null;
  private mediaLoadToken = 0;
  @ViewChild('profileMenuVideo') private profileMenuVideo?: ElementRef<HTMLVideoElement>;
  searchResults = computed(() => {
    const terms = this.searchQuery().trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return { cars: [], accounts: [] };

    const matches = (values: string[]) => {
      const searchableText = values.join(' ').toLocaleLowerCase();
      return terms.every(term => searchableText.includes(term));
    };

    return {
      cars: this.carService.cars().filter(car => matches([
        car.id, car.title, car.description, car.plant, car.line, car.status, car.severity, car.owner, car.approver
      ])).slice(0, 5),
      accounts: this.authService.accounts().filter(account =>
        matches([account.name, account.email, account.role])
      ).slice(0, 5)
    };
  });

  constructor() {
    effect(() => {
      void this.loadProfileMedia(this.authService.currentUser()?.id ?? null);
    });
  }

  ngOnDestroy() {
    this.revokeProfileUrls();
  }

  openProfileEditor() {
    this.stopProfileMenuVideo();
    this.profileMenuOpen.set(false);
    this.profileMediaError.set('');
    this.profileEditorOpen.set(true);
    if (!this.profileMediaLoaded()) {
      void this.loadProfileMedia(this.authService.currentUser()?.id ?? null);
    }
  }

  closeProfileEditor() {
    this.profileEditorOpen.set(false);
    this.profileMediaError.set('');
  }

  toggleProfileMenu() {
    if (this.profileMenuOpen()) {
      this.stopProfileMenuVideo();
      this.profileMenuOpen.set(false);
      return;
    }
    this.profileMenuOpen.set(true);
  }

  private stopProfileMenuVideo() {
    this.profileMenuVideo?.nativeElement.pause();
  }

  async uploadProfileMedia(kind: ProfileMediaKind, event: Event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const expectedType = kind === 'image' ? 'image/' : 'video/';
    const maxSize = kind === 'image' ? MAX_PROFILE_IMAGE_SIZE : MAX_PROFILE_VIDEO_SIZE;
    if (!file.type.startsWith(expectedType)) {
      this.profileMediaError.set(`Choose a valid ${kind} file.`);
      return;
    }
    if (file.size > maxSize) {
      this.profileMediaError.set(
        kind === 'image' ? 'Profile images must be 5 MB or smaller.' : 'Profile videos must be 50 MB or smaller.'
      );
      return;
    }

    const accountId = this.authService.currentUser()?.id;
    if (!accountId) {
      this.profileMediaError.set('Sign in before updating profile media.');
      return;
    }

    this.profileMediaBusy.set(true);
    this.profileMediaError.set('');
    try {
      await this.profileMediaService.save(accountId, kind, file);
      this.setProfileMediaUrl(kind === 'image' ? 'video' : 'image', null);
      this.setProfileMediaUrl(kind, file);
    } catch (error) {
      this.profileMediaError.set(error instanceof Error ? error.message : 'Could not save this profile file.');
    } finally {
      this.profileMediaBusy.set(false);
    }
  }

  async removeProfileMedia(kind: ProfileMediaKind) {
    const accountId = this.authService.currentUser()?.id;
    if (!accountId) return;

    this.profileMediaBusy.set(true);
    this.profileMediaError.set('');
    try {
      await this.profileMediaService.remove(accountId, kind);
      this.setProfileMediaUrl(kind, null);
    } catch (error) {
      this.profileMediaError.set(error instanceof Error ? error.message : 'Could not remove this profile file.');
    } finally {
      this.profileMediaBusy.set(false);
    }
  }

  private async loadProfileMedia(accountId: string | null) {
    const requestToken = ++this.mediaLoadToken;
    this.stopProfileMenuVideo();
    this.profileMenuOpen.set(false);
    this.revokeProfileUrls();
    this.profileImageUrl.set(null);
    this.profileVideoUrl.set(null);
    this.profileMediaLoaded.set(false);
    if (!accountId) return;

    try {
      const [image, video] = await Promise.all([
        this.profileMediaService.get(accountId, 'image'),
        this.profileMediaService.get(accountId, 'video')
      ]);
      if (requestToken !== this.mediaLoadToken) return;
      this.setProfileMediaUrl('image', image);
      this.setProfileMediaUrl('video', video);
      this.profileMediaError.set('');
    } catch (error) {
      if (requestToken !== this.mediaLoadToken) return;
      this.profileMediaError.set(error instanceof Error ? error.message : 'Could not load profile media.');
    } finally {
      if (requestToken === this.mediaLoadToken) this.profileMediaLoaded.set(true);
    }
  }

  private setProfileMediaUrl(kind: ProfileMediaKind, blob: Blob | null) {
    if (kind === 'image') {
      if (this.imageObjectUrl) URL.revokeObjectURL(this.imageObjectUrl);
      this.imageObjectUrl = blob ? URL.createObjectURL(blob) : null;
      this.profileImageUrl.set(this.imageObjectUrl);
      return;
    }

    if (this.videoObjectUrl) URL.revokeObjectURL(this.videoObjectUrl);
    this.videoObjectUrl = blob ? URL.createObjectURL(blob) : null;
    this.profileVideoUrl.set(this.videoObjectUrl);
  }

  private revokeProfileUrls() {
    if (this.imageObjectUrl) URL.revokeObjectURL(this.imageObjectUrl);
    if (this.videoObjectUrl) URL.revokeObjectURL(this.videoObjectUrl);
    this.imageObjectUrl = null;
    this.videoObjectUrl = null;
  }

  signOut() {
    this.stopProfileMenuVideo();
    this.profileMenuOpen.set(false);
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }

  updateSearch(event: Event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    this.searchQuery.set(input.value);
    this.searchOpen.set(true);
  }

  onSearchFocusOut(event: FocusEvent) {
    const wrapper = event.currentTarget;
    const nextTarget = event.relatedTarget;
    if (wrapper instanceof HTMLElement && (!(nextTarget instanceof Node) || !wrapper.contains(nextTarget))) {
      this.searchOpen.set(false);
    }
  }

  clearSearch() {
    this.searchQuery.set('');
    this.searchOpen.set(false);
  }

  closeSearch() {
    this.searchOpen.set(false);
  }

  openFirstSearchResult() {
    const results = this.searchResults();
    const firstCar = results.cars[0];
    if (firstCar) {
      this.openCar(firstCar.id);
      return;
    }
    const firstAccount = results.accounts[0];
    if (firstAccount) this.openTeamMember(firstAccount.name);
  }

  openCar(id: string) {
    this.clearSearch();
    this.router.navigate(['/cars', id]);
  }

  openTeamMember(name: string) {
    this.clearSearch();
    this.router.navigate(['/users'], { queryParams: { search: name } });
  }
}
