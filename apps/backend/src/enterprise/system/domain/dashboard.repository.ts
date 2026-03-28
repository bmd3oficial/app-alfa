export interface ClientLocation {
  state: string | null
  city: string | null
  client_count: number
}

export interface DashboardClientLocation {
  id: number
  state: string
  city: string
  clientCount: number
  observations: string | null
  userId: string
  createdAt: Date
  updatedAt: Date
}

export interface CreateDashboardClientLocationInput {
  state: string
  city: string
  clientCount?: number
  observations?: string | null
  userId: string
}

export interface UpdateDashboardClientLocationInput {
  state?: string
  city?: string
  clientCount?: number
  observations?: string | null
}

export interface WasteType {
  id: number
  name: string
  quantityTons: string
  collectionDate: Date
  location: string
  clientName: string
  colorCode: string | null
  observations: string | null
  userId: string
  createdAt: Date
  updatedAt: Date
}

export interface CreateWasteTypeInput {
  name: string
  quantityTons: string
  collectionDate: string
  location: string
  clientName: string
  colorCode?: string | null
  observations?: string | null
  userId: string
}

export interface UpdateWasteTypeInput {
  name?: string
  quantityTons?: string
  collectionDate?: string
  location?: string
  clientName?: string
  colorCode?: string | null
  observations?: string | null
}

export interface DashboardRepository {
  listClientLocations(): Promise<ClientLocation[]>
  listWasteTypes(options: {
    limit: number
    offset: number
  }): Promise<{ data: WasteType[]; total: number }>

  // Dashboard Client Locations CRUD
  listDashboardClientLocations(): Promise<DashboardClientLocation[]>
  createDashboardClientLocation(
    input: CreateDashboardClientLocationInput
  ): Promise<DashboardClientLocation>
  updateDashboardClientLocation(
    id: number,
    input: UpdateDashboardClientLocationInput
  ): Promise<DashboardClientLocation | null>
  deleteDashboardClientLocation(id: number): Promise<boolean>

  // Waste Types CRUD
  createWasteType(input: CreateWasteTypeInput): Promise<WasteType>
  updateWasteType(id: number, input: UpdateWasteTypeInput): Promise<WasteType | null>
  deleteWasteType(id: number): Promise<boolean>
}
