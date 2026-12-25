'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.TankLevelProportional = function()
{
    this.name = "TankLevelProportional";
    this.title = "Tank Level #1: Proportional Control";
    this.boilerPlateCode = "function controlFunction(tank)\n{\n  // 0 = valve closed, 1 = valve fully open\n  return 0.5;\n}";
    this.sampleSolution = "function controlFunction(tank)\n{\n  // Idea: The higher the level is above the setpoint,\n  // the further the outlet valve should open.\n  // The bias is the valve opening at zero error.\n  // Notice in the plot that the level does not settle\n  // exactly at the setpoint. The remaining error is\n  // called 'offset'. It is needed to hold the valve\n  // away from the bias.\n  \n  var bias = 0.5;\n  var Kc = 2;\n  var error = tank.level - tank.setpoint;\n  monitor('error', error);\n  return bias + Kc * error;\n}";
    this.difficultyRating = 1;
    this.description = "Keep the level within 0.1 m of the setpoint for 5 minutes. Then the inflow changes and you have to do it again. Do not let the tank overflow!<br/><br/>The inflow of the tank cannot be measured and changes without warning. Your function sets the opening of the <b>outlet</b> valve, from 0 (closed) to 1 (fully open). One second on the screen is one minute in the plant. The valve and the level sensor need some time to respond, so see what happens when the controller gain is too high.";
    this.model = new Models.Tank({level: 1.6, setpoint: 1, tolerance: 0.1, inflowSteps: [0.6, 0.4]});
}


Levels.TankLevelProportional.prototype.levelComplete = function(){return this.model.completed();}

Levels.TankLevelProportional.prototype.levelFailed = function(){return this.model.overflowed();}

Levels.TankLevelProportional.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.TankLevelProportional.prototype.getSimulationTime = function() {return this.model.T;}

Levels.TankLevelProportional.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.TankLevelProportional.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
