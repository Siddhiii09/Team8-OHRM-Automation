Feature: Candidate Search and Sorting on Candidates Page
  As a recruiter, I want to search and sort candidates easily so I can find applicants quickly.

  Background:
    Given I am logged in to OrangeHRM
    And I go to the Recruitment module
    And I open the Candidates tab

  @TC_functionalTesting_Candidates_01
  Scenario Outline: Verify that searching by candidate name shows "<candidateName>"
    When I type "<candidateName>" into the search box
    And I click the search icon
    Then I see "<candidateName>" in the candidate list

    Examples:
      | candidateName |
      | James Walker  |
      | Ethan Carter  |
      | Jason Tan     |
      | Priya Raman   |

  @TC_functionalTesting_Candidates_02
  Scenario: Verify that partial candidate name search shows all matching candidates
    When I type "Pri" into the search box
    And I click the search icon
    Then every candidate shown has "Pri" in their name

  @TC_functionalTesting_Candidates_03
  Scenario: Verify that candidate search is not case-sensitive
    When I type "james walker" into the search box
    And I click the search icon
    Then I see "James Walker" in the candidate list

  @TC_sanityTesting_Candidates_04
  Scenario: Verify that clearing the search box shows all candidates again
    Given I check the total number of candidates
    When I type "James Walker" into the search box
    And I click the search icon
    And I see "James Walker" in the candidate list
    And I clear the search box
    And I click the search icon
    Then the candidate count matches the full list again

  @TC_functionalTesting_Candidates_05
  Scenario: Verify that candidate names can be sorted in ascending order
    When I click the sort icon on the Candidate column
    And I pick "Ascending"
    Then the candidate names are listed from A to Z

  @TC_functionalTesting_Candidates_06
  Scenario: Verify that candidate names can be sorted in descending order
    When I click the sort icon on the Candidate column
    And I pick "Descending"
    Then the candidate names are listed from Z to A

  @TC_negativeTesting_Candidates_07
  Scenario: Verify that searching an unknown candidate name shows no records
    When I type "XYZ@123Invalid" into the search box
    And I click the search icon
    Then I see a no-results message
    But I don't see any candidate cards

  @TC_negativeTesting_Candidates_08
  Scenario: Verify that searching with special characters shows no records or errors
    When I type "@#$%&*!" into the search box
    And I click the search icon
    Then I see a no-results message
    But I don't see any candidate cards or error alerts

  @TC_boundaryTesting_Candidates_09
  Scenario: Verify that searching with 300 characters works without crashing
    When I paste "a" repeated 300 times into the search box
    And I click the search icon
    Then I see a no-results message
    But I don't see any candidate cards and the page stays responsive
