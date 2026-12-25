'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.TankLevelWindup = function()
{
    this.name = "TankLevelWindup";
    this.title = "Tank Level #3: Integral Windup";
    this.boilerPlateCode = "function controlFunction(tank)\n{\n  // 0 = valve closed, 1 = valve fully open\n  return 0.5;\n}";
    this.sampleSolution = "var integral = 0;\nfunction controlFunction(tank)\n{\n  // While the tank fills, the valve is fully closed and\n  // cannot close any further. If the integral keeps growing\n  // during that time ('windup'), it holds the valve closed\n  // long after the level has passed the setpoint.\n  // Idea: Stop integrating while the valve is saturated.\n  \n  var delta_t = 0.02; // The simulation time step\n  var Kc = 1.5;       // controller gain\n  var Ti = 4;         // integral time [min]\n  \n  var error = tank.level - tank.setpoint;\n  var valve = 0.5 + Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  monitor('integral', integral);\n  return valve;\n}";
    this.difficultyRating = 2;
    this.description = "Start up the almost empty tank. Fill it to the setpoint, which is close to the rim, without overflowing. Then keep the level within 0.02 m of the setpoint for 5 minutes, before and after a change of the inflow.<br/><br/>The inflow of the tank cannot be measured and changes without warning. Your function sets the opening of the <b>outlet</b> valve, from 0 (closed) to 1 (fully open). One second on the screen is one minute in the plant. Try your PI controller from the previous level first and watch the valve in the plot.";
    this.model = new Models.Tank({level: 0.1, setpoint: 1.6, valve: 0, tolerance: 0.02, inflowSteps: [0.4, 0.75]});
}


Levels.TankLevelWindup.prototype.levelComplete = function(){return this.model.completed();}

Levels.TankLevelWindup.prototype.levelFailed = function(){return this.model.overflowed();}

Levels.TankLevelWindup.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.TankLevelWindup.prototype.getSimulationTime = function() {return this.model.T;}

Levels.TankLevelWindup.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.TankLevelWindup.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
