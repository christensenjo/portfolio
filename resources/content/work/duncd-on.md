+++
name = "dunc'd on"
role = "lead dev"
href = "https://primestats.net/login"
order = 1
start = "2024-11"
stack = ["Laravel", "PHP", "Inertia", "Vue", "PostgreSQL", "Redis", "Laravel Reverb", "Laravel Cloud"]
summary = "lead developer for prime stats, an NBA statistics portal including tracking data, luck adjustment, and live game stats for subscribers of dunc'd on prime."
+++

prime stats is a frontier NBA statistics platform with traditional and advanced stats. it's built by a team with decades of experience in basketball analytics, includes statistics like luck adjustment and 'rim points saved' that can drive new insights, and allows for advanced filtering not found elsewhere. the UI is built to end the hellish menu diving that often accompanies stats apps.

i'm lead developer of prime stats. i am responsible for all technical decisions and work across the full stack, implementing the majority of features, bugfixes, infrastructure, and database work.

when a shot is taken in a game, NBA scorekeepers and assistive technology add it to their proprietary play by play feed. prime stats fetches that feed, runs it through our own custom transformation pipeline, and caches the results. this pipeline tracks things such as game phase (halfcourt, oreb, fastbreak), late clock or clutch, transition origin (off steal, off make, off miss, off FTs), and more. websockets deliver a fresh, fully-transformed set of play by play data and derived statistics.

prime stats is currently in private beta: subscribers to dunc'd on prime have access to live game functionality while we finish perfecting the full season-long data pipeline and filtering capabilities.

i'd been listening to dunc'd on for going on a decade when i got the chance to build prime stats. it's been an awesome opportunity to dive deep into my basketball passion, while at the same time letting me grow my skills across the entire software development lifecycle.
