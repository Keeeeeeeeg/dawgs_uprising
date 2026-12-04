import sys,importlib,time;sys.path.insert(0,'/home/claude/garage')
from gklib import *
s=reset();importlib.import_module(sys.argv[1]).build();t=time.time();objs=realize();print(stats(objs),round(time.time()-t,1))
