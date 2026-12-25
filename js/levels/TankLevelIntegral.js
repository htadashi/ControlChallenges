'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.TankLevelIntegral = function()
{
    this.name = "TankLevelIntegral";
    this.title = "Tank Level #2: Integral Action";
    this.boilerPlateCode = "function controlFunction(tank)\n{\n  // 0 = valve closed, 1 = valve fully open\n  return 0.5;\n}";
    this.sampleSolution = "var integral = 0;\nfunction controlFunction(tank)\n{\n  // Idea: Add up the error over time. The integral keeps\n  // moving the valve until the error is zero, so it finds\n  // the right valve opening for any inflow.\n  // This is a proportional-integral (PI) controller.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 1.5;       // controller gain\n  var Ti = 4;         // integral time [min]\n  \n  var error = tank.level - tank.setpoint;\n  integral += delta_t * error;\n  monitor('integral', integral);\n  return 0.5 + Kc * (error + integral / Ti);\n}";
    this.difficultyRating = 1;
    this.description = "Same tank, but now the level must stay within 0.02 m of the setpoint for 5 minutes. Then the inflow changes, twice in total, and you have to do it again each time.<br/><br/>The inflow of the tank cannot be measured and changes without warning. Your function sets the opening of the <b>outlet</b> valve, from 0 (closed) to 1 (fully open). One second on the screen is one minute in the plant. A proportional controller leaves an offset, and raising its gain to shrink the offset makes the loop oscillate.";
    this.model = new Models.Tank({level: 1, setpoint: 1, tolerance: 0.02, inflowSteps: [0.5, 0.8, 0.3]});
}


Levels.TankLevelIntegral.prototype.levelComplete = function(){return this.model.completed();}

Levels.TankLevelIntegral.prototype.levelFailed = function(){return this.model.overflowed();}

Levels.TankLevelIntegral.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.TankLevelIntegral.prototype.getSimulationTime = function() {return this.model.T;}

Levels.TankLevelIntegral.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.TankLevelIntegral.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
