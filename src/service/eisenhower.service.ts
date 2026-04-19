import type { 
  EisenhowerMapping, 
  CreateEisenhowerMappingDTO,
} from '../types/focus.types';
import { MatrizEisenhower } from '../types/focus.types';

// Mock data storage - now just stores mappings between tasks and quadrants
let eisenhowerMappings: EisenhowerMapping[] = [
  {
    id: '1',
    taskId: '1', // Links to "Complete project proposal" from task.service.ts
    quadrant: MatrizEisenhower.IMPORTANTE_E_URGENTE,
    createdAt: new Date('2026-01-30'),
  },
  {
    id: '2',
    taskId: '3', // Links to "Prepare presentation" from task.service.ts
    quadrant: MatrizEisenhower.IMPORTANTE_E_URGENTE,
    createdAt: new Date('2026-01-29'),
  },
  {
    id: '3',
    taskId: '4', // Links to "Read TypeScript book" from task.service.ts
    quadrant: MatrizEisenhower.IMPORTANTE_E_NAO_URGENTE,
    createdAt: new Date('2026-01-25'),
  },
];

// Simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const eisenhowerService = {
  // Get all mappings
  async getMappings(): Promise<EisenhowerMapping[]> {
    await delay(200);
    return [...eisenhowerMappings];
  },

  // Get mappings by quadrant
  async getMappingsByQuadrant(quadrant: MatrizEisenhower): Promise<EisenhowerMapping[]> {
    await delay(200);
    return eisenhowerMappings.filter(mapping => mapping.quadrant === quadrant);
  },

  // Create a new mapping (add existing task to matrix)
  async createMapping(data: CreateEisenhowerMappingDTO): Promise<EisenhowerMapping> {
    await delay(300);
    
    // Check if task is already in the matrix
    const existing = eisenhowerMappings.find(m => m.taskId === data.taskId);
    if (existing) {
      throw new Error('Task is already in the Eisenhower Matrix');
    }
    
    const newMapping: EisenhowerMapping = {
      id: Date.now().toString(),
      taskId: data.taskId,
      quadrant: data.quadrant,
      createdAt: new Date(),
    };
    
    eisenhowerMappings.push(newMapping);
    return newMapping;
  },

  // Update mapping quadrant (move task to different quadrant)
  async updateMappingQuadrant(id: string, quadrant: MatrizEisenhower): Promise<EisenhowerMapping> {
    await delay(300);
    
    const mapping = eisenhowerMappings.find(m => m.id === id);
    if (!mapping) {
      throw new Error('Mapping not found');
    }
    
    mapping.quadrant = quadrant;
    return mapping;
  },

  // Delete a mapping (remove task from matrix)
  async deleteMapping(id: string): Promise<void> {
    await delay(300);
    
    const index = eisenhowerMappings.findIndex(m => m.id === id);
    if (index === -1) {
      throw new Error('Mapping not found');
    }
    
    eisenhowerMappings.splice(index, 1);
  },

  // Remove mapping by task ID
  async deleteMappingByTaskId(taskId: string): Promise<void> {
    await delay(300);
    
    eisenhowerMappings = eisenhowerMappings.filter(m => m.taskId !== taskId);
  },
};
