#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { defineStacks } from '../lib/app';

const app = new cdk.App();
defineStacks(app);
app.synth();
