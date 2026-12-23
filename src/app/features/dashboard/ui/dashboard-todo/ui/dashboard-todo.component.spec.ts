import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { DashboardTodoFacade } from '@features/dashboard/ui/dashboard-todo/dashboard-todo.facade';
import { DashboardTodoComponent } from './dashboard-todo.component';

describe('DashboardTodoComponent', () => {
  let component: DashboardTodoComponent;
  let fixture: ComponentFixture<DashboardTodoComponent>;
  let facadeMock: {
    todoList: WritableSignal<{
      favorites: boolean;
    }>;
    hasTodo: WritableSignal<boolean>;
    openFavoriteSelection: Mock;
  };

  const setup = async (todoList = { favorites: true }, hasTodo = true) => {
    facadeMock = {
      todoList: signal(todoList),
      hasTodo: signal(hasTodo),
      openFavoriteSelection: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [DashboardTodoComponent],
      providers: [
        { provide: DashboardTodoFacade, useValue: facadeMock },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    });

    fixture = TestBed.createComponent(DashboardTodoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };

  it('should create', async () => {
    await setup();

    expect(component).toBeTruthy();
  });

  describe('when favorites todo is active', () => {
    beforeEach(async () => {
      await setup({ favorites: true }, true);
    });

    it('should display the favorites todo item', () => {
      const todoItem = fixture.debugElement.query(By.css('.todo-list li'));

      expect(todoItem).toBeTruthy();
    });

    it('should display the todo title', () => {
      const todoTitle = fixture.debugElement.query(By.css('.todo-title'));

      expect(todoTitle.nativeElement.textContent).toContain(
        "Configurez votre périmètre d'inventorisation",
      );
    });

    it('should display the configure button', () => {
      const button = fixture.debugElement.query(By.css('actee-button'));

      expect(button).toBeTruthy();
    });

    it('should call openFavoriteSelection when button is clicked', () => {
      const button = fixture.debugElement.query(By.css('actee-button'));

      button.triggerEventHandler('clicked', null);

      expect(facadeMock.openFavoriteSelection).toHaveBeenCalled();
    });
  });

  describe('when favorites todo is not active', () => {
    beforeEach(async () => {
      await setup({ favorites: false }, false);
    });

    it('should not display the favorites todo item', () => {
      const todoItem = fixture.debugElement.query(By.css('.todo-list li'));

      expect(todoItem).toBeNull();
    });
  });

  describe('title section', () => {
    beforeEach(async () => {
      await setup();
    });

    it('should display the title "À faire"', () => {
      const title = fixture.debugElement.query(By.css('.title'));

      expect(title.nativeElement.textContent).toContain('À faire');
    });
  });
});
