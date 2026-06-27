# Development Standards & Auction Rules

## Code Quality Rules
* Use TypeScript everywhere.
* Create reusable components.
* Avoid duplicate code.
* Separate UI from business logic.
* Organize files logically.
* Handle errors gracefully.
* Use meaningful names.
* Keep code clean and maintainable.

## Auction Rules
* Every team starts with 100,000 Tech Coins.
* Only bids higher than the current bid are accepted.
* No team can bid more than its remaining budget.
* Every valid bid resets the timer to 10 seconds.
* When the timer reaches zero:
  * Auction closes.
  * Highest bidder wins.
  * Budget decreases automatically.
  * Item is assigned.
  * Leaderboard updates.
  * Move to next item.

## Mystery Boxes
* Rewards: Bonus Coins, Free Technology, Steal Technology, Swap Technology, Double Next Bid, Budget Refund.
* Penalties: Lose Coins, Skip One Round, Lose Purchased Technology, Bid Cooldown.
* Reveal using animated card flip.
