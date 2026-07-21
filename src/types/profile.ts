export interface ProfileResponse {
  name: string
  email: string
  firstName: string | null
  lastName: string | null
  phoneNumber: string | null
  timeZone: string
  preferredCurrencyId: string
  currencyCode: string
  currencySymbol: string
  currencyName: string
  profilePhotoUrl: string | null
  emailVerified: boolean
  emailVerifiedAt: string | null
  createdAt: string
}

export interface UpdateProfileRequest {
  firstName?: string
  lastName?: string
  phoneNumber?: string
  timeZone?: string
  preferredCurrencyId?: string
  profilePhotoUrl?: string
}
