'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.TankLevelSetpoint = function()
{
    this.name = 'TankLevelSetpoint';
    this.title = 'Tank Level Setpoint';
    this.boilerPlateCode = "function controlFunction(tank){\n  return 0.0;\n};";
    this.sampleSolution = "var integral = 0;\nfunction controlFunction(tank){\n  var err = tank.targetLevel - tank.level;\n  integral += 0.02 * err;\n  integral = Math.max(-2, Math.min(2, integral));\n\n  var u = 15.0 * err + 1.8 * integral;\n\n  monitor('err', err);\n  monitor('integral', integral);\n  monitor('u', u);\n  return u;\n};\n";
    this.difficultyRating = 2;
    this.description = 'Settle the tank level at the target and keep it within ±2% of the target for at least 60 seconds.';
    this.model = new Models.TankLevel({});
}

Levels.TankLevelSetpoint.prototype.levelComplete = function(){return this.model.holdTimer >= 60.0;}

Levels.TankLevelSetpoint.prototype.levelFailed = function(){return false;}

Levels.TankLevelSetpoint.prototype.simulate = function(dt, controlFunc)
{ this.model.simulate(dt, controlFunc); }

Levels.TankLevelSetpoint.prototype.getSimulationTime = function() {return this.model.T;}

Levels.TankLevelSetpoint.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.TankLevelSetpoint.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
