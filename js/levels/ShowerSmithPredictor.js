'use strict';
if (typeof Levels === 'undefined') var Levels = {};

Levels.ShowerSmithPredictor = function()
{
    this.name = "ShowerSmithPredictor";
    this.title = "Shower #2: Smith Predictor";
    this.boilerPlateCode = "function controlFunction(shower)\n{\n  // 0 = only cold water, 1 = only hot water\n  // This is a step test: The valve is moved once and then\n  // left alone. Watch how the temperature responds.\n  if(shower.T < 5) return 0;\n  return 0.4;\n}";
    this.sampleSolution = "// Process model from a step test\nvar gain = 50;     // [C]\nvar lag = 4;       // [s]\nvar deadTime = 8;  // [s]\n\nvar delta_t = 0.02; // The simulation time step\nvar model = 0;      // modelled temperature change at the valve\nvar pipe = [];      // the same, but still on its way through the pipe\nfor(var i = 0; i < Math.round(deadTime / delta_t); i++) pipe.push(0);\n\nvar integral = 0;\nfunction controlFunction(shower)\n{\n  // Idea: Simulate the process inside the controller. The\n  // model knows which water is already in the pipe, so the\n  // controller can act on the temperature that will arrive\n  // instead of the one that is measured now.\n  // This is called a 'Smith predictor'.\n  var predicted = shower.temperature + (model - pipe[0]);\n  monitor('predicted temperature', predicted);\n  \n  // PI controller, tuned as if there were no dead time\n  var Kc = lag / (gain * 1.3);\n  var Ti = lag;\n  var error = shower.setpoint - predicted;\n  var valve = Kc * (error + integral / Ti);\n  if(valve > 0 && valve < 1) integral += delta_t * error;\n  valve = Math.max(0, Math.min(1, valve));\n  \n  // Update the model\n  model += delta_t * (gain * valve - model) / lag;\n  pipe.push(model);\n  pipe.shift();\n  return valve;\n}";
    this.difficultyRating = 3;
    this.description = "The pipe is much longer now, with a dead time of 8 seconds. Everything else is nearly the same as before. The setpoint changes three times. Keep the shower within 1 \u00b0C of each setpoint for 5 seconds, and finish before the boiler is empty after 80 seconds. Never let the shower reach 48 \u00b0C!<br/><br/>A PI controller has to be tuned so slowly that you will run out of hot water. Hint: Your controller knows which valve openings it has used in the last 8 seconds, so it can predict the temperature of the water that is still in the pipe.";
    this.model = new Models.Shower({deadTime: 8, lag: 4, timeLimit: 80, timeWindow: 80, steps: [
        {setpoint: 35, hotTemp: 55},
        {setpoint: 41, hotTemp: 55},
        {setpoint: 35, hotTemp: 55},
        {setpoint: 40, hotTemp: 55}]});
}


Levels.ShowerSmithPredictor.prototype.levelComplete = function(){return this.model.completed();}

Levels.ShowerSmithPredictor.prototype.levelFailed = function(){return this.model.tooHot() || this.model.boilerEmpty();}

Levels.ShowerSmithPredictor.prototype.simulate = function (dt, controlFunc)
{ this.model.simulate (dt, controlFunc); }

Levels.ShowerSmithPredictor.prototype.getSimulationTime = function() {return this.model.T;}

Levels.ShowerSmithPredictor.prototype.draw = function(ctx, canvas){this.model.draw(ctx, canvas);}

Levels.ShowerSmithPredictor.prototype.infoText = function(ctx, canvas){return this.model.infoText();}
