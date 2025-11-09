/**
 * Unit tests for TaskQueue
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  TaskQueue,
  TaskPriority,
  TaskStatus,
  TaskBreakdown,
} from '../../task-queue/taskQueue.js';

describe('TaskQueue', () => {
  let queue: TaskQueue;

  beforeEach(() => {
    queue = new TaskQueue();
  });

  describe('addTask', () => {
    it('should add a task with default priority', () => {
      const task = queue.addTask({ description: 'Test task' });

      expect(task.description).toBe('Test task');
      expect(task.priority).toBe(TaskPriority.NORMAL);
      expect(task.status).toBe(TaskStatus.PENDING);
      expect(task.id).toBeDefined();
    });

    it('should add a task with specified priority', () => {
      const task = queue.addTask({
        description: 'Urgent task',
        priority: TaskPriority.URGENT,
      });

      expect(task.priority).toBe(TaskPriority.URGENT);
    });

    it('should add a task with dependencies', () => {
      const task1 = queue.addTask({ description: 'Task 1' });
      const task2 = queue.addTask({
        description: 'Task 2',
        dependencies: [task1.id],
      });

      expect(task2.dependencies).toContain(task1.id);
    });
  });

  describe('addTasks', () => {
    it('should add multiple tasks', () => {
      const tasks = queue.addTasks([
        { description: 'Task 1' },
        { description: 'Task 2' },
        { description: 'Task 3' },
      ]);

      expect(tasks).toHaveLength(3);
      expect(tasks[0].description).toBe('Task 1');
      expect(tasks[1].description).toBe('Task 2');
      expect(tasks[2].description).toBe('Task 3');
    });
  });

  describe('getNextTask', () => {
    it('should return null when no tasks', () => {
      const task = queue.getNextTask();
      expect(task).toBeNull();
    });

    it('should return highest priority task', () => {
      queue.addTask({ description: 'Normal', priority: TaskPriority.NORMAL });
      queue.addTask({ description: 'Urgent', priority: TaskPriority.URGENT });
      queue.addTask({ description: 'Low', priority: TaskPriority.LOW });

      const task = queue.getNextTask();
      expect(task?.description).toBe('Urgent');
    });

    it('should not return task with unmet dependencies', () => {
      const task1 = queue.addTask({ description: 'Task 1' });
      queue.addTask({
        description: 'Task 2',
        dependencies: [task1.id],
      });

      const nextTask = queue.getNextTask();
      expect(nextTask?.description).toBe('Task 1');
    });

    it('should return task after dependencies are completed', () => {
      const task1 = queue.addTask({ description: 'Task 1' });
      const task2 = queue.addTask({
        description: 'Task 2',
        dependencies: [task1.id],
      });

      queue.startTask(task1.id);
      queue.completeTask(task1.id);

      const nextTask = queue.getNextTask();
      expect(nextTask?.id).toBe(task2.id);
    });
  });

  describe('startTask', () => {
    it('should change task status to IN_PROGRESS', () => {
      const task = queue.addTask({ description: 'Test task' });
      queue.startTask(task.id);

      const retrieved = queue.getTask(task.id);
      expect(retrieved?.status).toBe(TaskStatus.IN_PROGRESS);
      expect(retrieved?.startedAt).toBeDefined();
    });

    it('should return false for non-existent task', () => {
      const result = queue.startTask('non_existent_id');
      expect(result).toBe(false);
    });
  });

  describe('completeTask', () => {
    it('should change task status to COMPLETED', () => {
      const task = queue.addTask({ description: 'Test task' });
      queue.startTask(task.id);
      queue.completeTask(task.id, 'Task result');

      const retrieved = queue.getTask(task.id);
      expect(retrieved?.status).toBe(TaskStatus.COMPLETED);
      expect(retrieved?.result).toBe('Task result');
      expect(retrieved?.completedAt).toBeDefined();
    });

    it('should return false for non-existent task', () => {
      const result = queue.completeTask('non_existent_id');
      expect(result).toBe(false);
    });
  });

  describe('failTask', () => {
    it('should change task status to FAILED', () => {
      const task = queue.addTask({ description: 'Test task' });
      queue.startTask(task.id);
      queue.failTask(task.id, 'Error message');

      const retrieved = queue.getTask(task.id);
      expect(retrieved?.status).toBe(TaskStatus.FAILED);
      expect(retrieved?.error).toBe('Error message');
    });
  });

  describe('hasPendingTasks', () => {
    it('should return false when no tasks', () => {
      expect(queue.hasPendingTasks()).toBe(false);
    });

    it('should return true when pending tasks exist', () => {
      queue.addTask({ description: 'Test task' });
      expect(queue.hasPendingTasks()).toBe(true);
    });

    it('should return false when all tasks completed', () => {
      const task = queue.addTask({ description: 'Test task' });
      queue.startTask(task.id);
      queue.completeTask(task.id);
      expect(queue.hasPendingTasks()).toBe(false);
    });
  });

  describe('getStatistics', () => {
    it('should return correct statistics', () => {
      const task1 = queue.addTask({ description: 'Task 1' });
      const task2 = queue.addTask({ description: 'Task 2' });
      const task3 = queue.addTask({ description: 'Task 3' });

      queue.startTask(task1.id);
      queue.completeTask(task1.id);
      queue.startTask(task2.id);

      const stats = queue.getStatistics();
      expect(stats.total).toBe(3);
      expect(stats.pending).toBe(1);
      expect(stats.inProgress).toBe(1);
      expect(stats.completed).toBe(1);
      expect(stats.failed).toBe(0);
    });
  });

  describe('clearCompleted', () => {
    it('should remove completed tasks', () => {
      const task1 = queue.addTask({ description: 'Task 1' });
      const task2 = queue.addTask({ description: 'Task 2' });

      queue.startTask(task1.id);
      queue.completeTask(task1.id);

      const cleared = queue.clearCompleted();
      expect(cleared).toBe(1);
      expect(queue.getTask(task1.id)).toBeUndefined();
      expect(queue.getTask(task2.id)).toBeDefined();
    });
  });
});

describe('TaskBreakdown', () => {
  describe('breakdownRequest', () => {
    it('should create single task for simple request', () => {
      const tasks = TaskBreakdown.breakdownRequest('Do something simple');
      expect(tasks).toHaveLength(1);
      expect(tasks[0].description).toBe('Do something simple');
    });

    it('should detect "then" pattern', () => {
      const tasks = TaskBreakdown.breakdownRequest(
        'First do this, then do that'
      );
      expect(tasks.length).toBeGreaterThan(1);
    });

    it('should detect "after" pattern', () => {
      const tasks = TaskBreakdown.breakdownRequest(
        'Do this first, after that do something else'
      );
      expect(tasks.length).toBeGreaterThan(1);
    });

    it('should detect numbered list pattern', () => {
      const tasks = TaskBreakdown.breakdownRequest(
        'Please do: 1. First task 2. Second task 3. Third task'
      );
      expect(tasks.length).toBeGreaterThan(1);
    });

    it('should create dependencies for sequential tasks', () => {
      const tasks = TaskBreakdown.breakdownRequest(
        'First do A, then do B, then do C'
      );
      if (tasks.length > 1) {
        expect(tasks[1].dependencies).toHaveLength(1);
      }
    });
  });
});
