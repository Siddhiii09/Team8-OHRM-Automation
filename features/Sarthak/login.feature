Feature: Login functionality

  Scenario: Verify successful login
    Given user is on the OrangeHRM login page
    When user enters valid credentials
    And user clicks the login button
    Then user should navigate to the dashboard