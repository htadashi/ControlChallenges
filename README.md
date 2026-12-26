# Control Challenges

Interactive control systems exercises that run in the browser. Write a controller in a few lines of JavaScript, press play, and watch whether it keeps the reactor cool, the pendulum upright or the rocket in one piece.

**[▶ Open the exercises](https://htadashi.github.io/ControlChallenges/)** (nothing to install, no account needed)

![A chemical reactor exercise: code editor on the left, animated reactor and time plots on the right](img/screenshot.png)

*An on/off controller loses control of a chemical reactor. Can you do better?*

## Getting started

1. Open the link above and choose a level with the grid button. If you are new, start with the three tutorial levels.
2. Edit `controlFunction` in the editor on the left. It receives the measurements and returns the control signal.
3. Press `Alt+Enter` to run your code. The level is complete when the goal in its description is reached.

This is a complete proportional controller for the first tank level:

```javascript
function controlFunction(tank)
{
  var error = tank.level - tank.setpoint;
  return 0.5 + 2 * error;  // opening of the outlet valve, 0 to 1
}
```

**Good to know**

- `controlFunction` is called every 0.02 seconds of simulation time.
- To remember something between calls, such as an integral, declare a variable outside the function.
- `monitor('name', value);` shows your own variables next to the measurements.
- The book button inserts a sample solution. Your own code is kept below it as a comment.
- Your code is saved only in your browser. Copy it somewhere else if you want to keep it or hand it in.

| Shortcut | Action |
|---|---|
| `Alt+Enter` | Restart with the current code |
| `Alt+P` | Pause or continue |
| `Esc` | Close a popup |

## Levels

| Topic | Exercise | What it covers |
|---|---|---|
| **Basics** | Tutorial | P, PD and PID control of a sliding block |
| **Process Control** | Tank Level | Proportional control and offset, integral action, integral windup |
| | Shower | Dead time, tuning from a step test, Smith predictor |
| | Chemical Reactor | Stabilizing an exothermic reactor, derivative action, start-up without thermal runaway |
| | pH Neutralization | Steep titration curve, linearization by a change of variables |
| **Balancing** | Ball on Platform | Balance, bounce and edge balance |
| | Inverted Pendulum | Stabilize and swing up |
| | Inverted Double Pendulum | Stabilize and swing up |
| **Vehicles and Flight** | Cruise Control | Constant and changing speed on a slope |
| | Driving | Steering and racing |
| | Multirotor | Hover, obstacles and flip |
| | Airplane | Takeoff and landing |
| | Rocket Landing | Landing, upside down, multiple rockets and hoverslam |

The arrows on each level button show its difficulty, from one (easy) to four (hard).

In the tank, reactor and pH levels, one second on the screen is one minute in the plant.

## Running it locally

There is no build step. Clone the repository and start any static web server in its folder, for example:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Some levels do not draw their images if you open `index.html` directly from the disk.

## Adding a level

1. **Model:** add the process to `js/models/`, or reuse an existing one with other parameters. It contains the differential equations, the animation and the list of variables.
2. **Level:** add a file to `js/levels/` with the description, starter code, sample solution, and the conditions for success and failure.
3. **Scripts:** load the new files in `index.html`.
4. **Menu:** add the level to `CC.levelTopics` in `js/ui.js`. A new group also needs a square thumbnail in `img/level_thumbnail/`, named after the group with `-` instead of spaces.

`js/models/Tank.js` and `js/levels/TankLevelProportional.js` are a good starting point. For time plots, see the example at the top of `js/TrendPlot.js`.

## Credits

This is a fork of [Control Challenges](https://github.com/janismac/ControlChallenges) by janismac, extended with process control exercises for chemical engineering students. The original version is [available here](https://janismac.github.io/ControlChallenges/).

Released under the [MIT License](LICENSE).
