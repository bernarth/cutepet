import { Service, computed, inject, resource } from '@angular/core';

import { AuthStore } from '@core/auth/auth.store';
import { PetInput } from './pet';
import { PetRepository } from './pet.repository';

/**
 * @description The pets of the signed in Google account. Guests and visitors have none.
 * Shared by the account page and the size calculator
 */
@Service()
export class PetsStore {
  private readonly auth = inject(AuthStore);
  private readonly repository = inject(PetRepository);

  private readonly petsResource = resource({
    params: () => (this.auth.isSignedIn() ? this.auth.user()?.id : undefined),
    loader: () => this.repository.listPets(),
  });

  readonly pets = computed(() => (this.petsResource.hasValue() ? this.petsResource.value() : []));
  readonly isLoading = computed(() => this.petsResource.isLoading());
  readonly hasError = computed(() => this.petsResource.status() === 'error');

  reload(): void {
    this.petsResource.reload();
  }

  async add(pet: PetInput): Promise<void> {
    await this.repository.addPet(pet);
    this.reload();
  }

  async update(id: number, pet: PetInput): Promise<void> {
    await this.repository.updatePet(id, pet);
    this.reload();
  }

  async remove(id: number): Promise<void> {
    await this.repository.deletePet(id);
    this.reload();
  }
}
