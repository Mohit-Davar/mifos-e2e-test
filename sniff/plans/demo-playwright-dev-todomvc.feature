Feature: Managing todos in TodoMVC
  As a user, I want to add, modify, and remove tasks so that I can manage my to-do list effectively.

  Background:
    Given the user navigates to "https://demo.playwright.dev/todomvc/"

  Scenario: Add a new todo item
    When the user fills the "What needs to be done?" input with "Buy groceries" and submits it
    Then the user should see "Buy groceries" in the todo list
    And the item count should increase to "1 item left"

  Scenario: Add multiple todo items
    Given there is "1 item left" in the list
    When the user fills the "What needs to be done?" input with "Walk the dog" and submits it
    Then the user should see "Walk the dog" added to the list
    And the item count should increase to "2 items left"

  Scenario: Mark a todo item as completed
    Given the list contains "Buy groceries" and is "2 items left"
    When the user toggles the "Buy groceries" item
    Then the "Buy groceries" item should be marked as completed
    And the item count should decrease to "1 item left"

  Scenario: Delete a todo item
    Given "Buy groceries" is marked as completed
    When the user deletes the "Buy groceries" item
    Then "Buy groceries" should no longer be visible in the todo list
    And the item count should remain "1 item left"